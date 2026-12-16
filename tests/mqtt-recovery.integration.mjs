// Use only the disposable loopback broker started by tests/mqtt-recovery.sh.
import assert from 'node:assert/strict';
import { createServer as httpServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { createServer as proxy } from 'node:net';
import { connect } from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';
import { createServer } from 'vite';
import { createPinia, setActivePinia } from 'pinia';
import mqtt from 'mqtt';
import { randomUUID } from 'node:crypto';
const root = fileURLToPath(new URL('../', import.meta.url));
const [tcp, web] = process.argv.slice(2).map(Number);
assert.ok(tcp > 1024 && web > 1024 && tcp !== web);
const vite = await createServer({
  root, configFile: false, envFile: false,
  resolve: { alias: { '@': root + 'src', '~': root } },
  server: { middlewareMode: true, hmr: { server: httpServer() } }, optimizeDeps: { disabled: true },
  plugins: [{
    name: 'offline-api',
    enforce: 'pre',
    resolveId(id) { if (id.endsWith('/src/service/api')) return '\0mock-api'; },
    load(id) { if (id === '\0mock-api') return 'export const inventoryApiByIP = () => { throw Error("no cabinet in this test") }'; }
  }]
});
const host = '127.0.0.1';
const clientId = 'local-' + randomUUID();
const uri = 'mqtt://' + host + ':' + tcp;
const sockets = new Set();
let blocked = false;
const net = proxy(left => {
  if (blocked) return left.destroy();
  const right = connect(web, host);
  sockets.add(left);
  for (const [a,b] of [[left,right],[right,left]]) {
    a.on('error', () => a.destroy());
    a.on('close', () => { sockets.delete(left); b.destroy(); });
  }
  left.pipe(right).pipe(left);
});
function cut() {
  blocked = true;
  for (const s of sockets) s.destroy();
}
async function until(fn, what, timeout = 12000) {
  const deadline = Date.now() + timeout;
  while (!fn()) { if (Date.now() > deadline) throw Error('timeout: ' + what); await delay(30); }
}
let app, reader;
try {
  await new Promise(resolve => net.listen(0,host,resolve));
  // Run the actual client with the older Android WebView feature set.
  const originalAt = Object.getOwnPropertyDescriptor(Array.prototype, 'at');
  delete Array.prototype.at;
  const { useMqttStore } = await vite.ssrLoadModule('/src/store/mqtt/index.ts');
  assert.equal([1,2].at(-1),2);
  if (originalAt) Object.defineProperty(Array.prototype, 'at', originalAt);
  console.log('PASS Array.at compatibility for Android WebView SUBACK');
  const { useDriverHeartbeatStore } = await vite.ssrLoadModule('/src/store/modules/driver-heartbeat.ts');
  setActivePinia(createPinia());
  app = useMqttStore();
  const health = useDriverHeartbeatStore();
  const settings = { clientId, host, port: net.address().port, path: '/mqtt', username: 'fixture', password: 'fixture', cleanSession:false };
  const seen = [];
  const topic = 'device/connection/status/mock117';
  const card = 'dk25_nfc/card/mock117';
  const packets = [];
  app.subscribe('device/connection/status/#',(msg, path) => {
    if (health.receive(msg, path)) packets.push(msg.Timestamp);
  });
  app.subscribe('dk25_nfc/card/#', msg => seen.push(msg.seq));
  const openReader = () => mqtt.connectAsync(uri,{connectTimeout:3000,reconnectPeriod:0});
  reader = await openReader();
  let sequence = 0;
  const emit = (t, value, retain = false) => reader.publishAsync(t,JSON.stringify(value),{qos:1,retain});
  const sendHeartbeat = async (retain=false) => {
    sequence++;
    await emit(topic, {ReaderId:'mock117',Timestamp: Date.now()+470000+sequence,mqtt:{connected:true,enabled:true},mcnfc:{connected:true,activated:true},xinlian:{connected:true,activated:true}}, retain);
  };
  await sendHeartbeat(true);
  await emit(card,{seq:'old'},true);
  // Simulate upgrading an old persistent session with pending non-retained QoS 1 messages.
  const old = await mqtt.connectAsync(uri, {clientId,clean:false,reconnectPeriod:0});
  await old.subscribeAsync(['dk25_nfc/card/#','device/connection/status/#'],{qos:1});
  await old.endAsync();
  await emit(card,{seq:'queued-before-upgrade'});
  await sendHeartbeat();
  app.initialize(settings);
  await until(() => app.isConnected, 'first Web connect');
  await until(() => app.client.liveSubscriptionsReady(), 'both SUBACKs');
  await delay(450);
  assert.equal(packets.length,0);
  assert.equal(seen.length,0);
  assert.equal(health.view().mqtt,false);
  console.log('PASS ignored retained messages and queued QoS 1 messages from old Web session');
  for (let i=0; i<3; i++) {
    await sendHeartbeat();
    await until(() => health.view().mcnfc, 'new heartbeat');
    await emit(card, {seq:i});
    await until(() => seen.includes(i), 'single scan');
    await delay(120);
    assert.equal(seen.length, i+1);
    assert.equal(packets.length,i+1);
    if (i===2) break;
    cut();
    await until(() => !app.isConnected, 'network loss');
    assert.equal(app.client.liveSubscriptionsReady(),false);
    assert.ok(!health.view().mcnfc && !health.view().mqtt);
    await delay(200);
    await sendHeartbeat();
    await emit(card, {seq:'while-Web-disconnected'});
    if(i===1) {
      // The private broker also loses the persistent subscription in this round.
      const clear = await mqtt.connectAsync(uri, {clientId, clean:true, reconnectPeriod:0});
      await clear.endAsync();
    }
    await reader.endAsync(true);
    await delay(450);
    blocked=false;
    reader = await openReader();
    await until(() => app.isConnected, 'automatic reconnect');
    await until(() => app.client.liveSubscriptionsReady(), 'both SUBACKs after outage');
    await delay(400);
    assert.ok(!health.view().mqtt);
    assert.equal(seen.length, i+1);
    assert.equal(packets.length, i+1);
    console.log('PASS no card or heartbeat replayed from outage, actual WS reconnect; broker session',i===0?'preserved':'cleared');
  }
  assert.deepEqual(seen,[0,1,2]);
  await reader.endAsync(true);
  reader = undefined;
  const wait = Number(process.env.HEARTBEAT_WAIT_MS || 0);
  if (wait) {
    const start=Date.now();
    await until(() => { health.tick(); return health.view().expired; }, 'real heartbeat expiry', wait+3000);
    assert.ok(app.isConnected && !health.view().mqtt && !health.view().mcnfc && !health.view().xinlian);
    console.log('PASS Web remains online while reader silent; elapsed_ms',Date.now()-start);
    const { driverRecovery } = await vite.ssrLoadModule('/src/utils/mqtt/driver-recovery.ts');
    let requests = 0;
    const check = driverRecovery(async flags => {
      assert.deepEqual(flags, { nfc: true, rfid: true });
      requests++;
      reader = await openReader();
      return { requested: true };
    });
    const recover = idle => check(health.view(), idle, app.isConnected, performance.now());
    await recover(false);
    assert.equal(requests,0);
    await Promise.all([recover(true),recover(true)]);
    await recover(true);
    assert.equal(requests,1);
    assert.equal(health.view().mqtt,false);
    console.log('PASS driver-reload fixture requested once after idle, still offline until heartbeat');
    await sendHeartbeat();
    await until(() => health.view().mqtt && health.view().mcnfc && health.view().xinlian, 'reader returns');
    await emit(card,{seq:3});
    await until(() => seen.includes(3),'scan after heartbeat timeout');
    await delay(200);
    assert.deepEqual(seen,[0,1,2,3]);
    console.log('PASS driver recovered with a fresh heartbeat, no replay or duplicate dispatch');
  }
  console.log('PASS unique scan events',JSON.stringify(seen));
} finally {
  app?.client?.disconnect();
  if (reader) await reader.endAsync(true);
  cut();
  net.close();
  await vite.close();
}
