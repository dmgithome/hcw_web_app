import assert from 'node:assert/strict';
import { createServer as httpServer } from 'node:http';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { setImmediate as flush } from 'node:timers/promises';
import { createPinia, setActivePinia } from 'pinia';
import { createServer } from 'vite';

// Exercise the actual MQTT watcher, Pinia actions and HTTP wrapper. Replace only
// the transport, unrelated UI dependencies and the physical device.
const root = fileURLToPath(new URL('../', import.meta.url));
const vite = await createServer({
  root, configFile: false, envFile: false,
  resolve: { alias: { '@': root + 'src', '~': root } },
  server: { middlewareMode: true, hmr: { server: httpServer() } }, optimizeDeps: { disabled: true },
  plugins: [{
    name: 'heartbeat-fixture', enforce: 'pre',
    resolveId(id, importer) {
      if (id.endsWith('/src/store')) return '\0stores';
      if (id === '../request' && importer?.endsWith('/api/cabinet.ts')) return '\0http';
      if (id === '../vein') return '\0vein';
      if (id === './utils/speechUtils' || id === './utils/nfc') return '\0helpers';
    },
    load(id) {
      if (id === '\0stores') return `
        export { useDeviceStore } from '/src/store/modules/cabinet/index.ts';
        export const useMqttStore = () => globalThis.fixture.mqtt;
        export const useAuthStore = null, useSystemStore = null;`;
      if (id === '\0http') return `export const request = {
        get: (...args) => globalThis.fixture.get(...args),
        post: (...args) => globalThis.fixture.post(...args)
      };`;
      if (id === '\0vein') return 'export const useVeinStore = () => { throw Error("unexpected vein initialization") };';
      if (id === '\0helpers') return 'export const speakText = null, transformNfcValueRule = null;';
    }
  }]
});
after(() => vite.close());
const { initHeartbeatEvent, stopHeartbeatEvent } = await vite.ssrLoadModule('/src/mqtt.ts');
const { useDriverHeartbeatStore, HEARTBEAT_TIMEOUT_MS: TTL } = await vite.ssrLoadModule('/src/store/modules/driver-heartbeat.ts');
const { useDeviceStore } = await vite.ssrLoadModule('/src/store/modules/cabinet/index.ts');
const mac = 'mock117';
const first = 1797419329002;
const postPath = '/api/cabinet/reportDeviceStatus';
const expected = status => [postPath, {id:1, macAddress:mac, status}];
function setup(t) {
  setActivePinia(createPinia());
  let timer, receive;
  const f = globalThis.fixture = {
    ms:0, rollback:0, ready:true, calls:[], lookups:[], mqtt:{
      client:{liveSubscriptionsReady:()=> f.ready},
      subscribe(topic, fn) { assert.equal(topic, 'device/connection/status/#'); receive=fn; },
      unsubscribe() {}
    },
    async get(url, config) {
      f.lookups.push([url,config.params]);
      if (f.noServer) return {error:{}, data:null};
      return {data:[{id:1, name:'领还台', macAddress:mac, type:'main', status:'online'}]};
    },
    async post(url, data) {
      f.calls.push([url,data]);
      return f.lostResponse ? {error:{},data:null} : {data:true};
    },
    async advance(ms, beat=false) {
      f.ms=ms;
      if (beat) receive({ReaderId:mac,Timestamp:Date.now(),mqtt:{connected:true}},'device/connection/status/'+mac);
      timer();
      await flush();
    }
  };
  globalThis.window = {setInterval(fn, period){ assert.equal(period,1000); timer=fn; }, clearInterval(){}};
  globalThis.document = {addEventListener(){}, removeEventListener(){}};
  t.mock.method(performance, 'now', () => f.ms);
  t.mock.method(Date, 'now', () => first + f.ms - f.rollback);
  f.health=useDriverHeartbeatStore();
  f.devices=useDeviceStore();
  f.health.connection(true);
  initHeartbeatEvent();
  t.after(() => {
    stopHeartbeatEvent();
    delete globalThis.fixture;
    delete globalThis.document;
    delete globalThis.window;
  });
  return f;
}

test('未登录冷启动，实测时间线回拨不误报，静默满 125 秒只更新一次状态，恢复后重新上线', async t => {
  const f=setup(t);
  await f.advance(0,true);
  assert.deepEqual(f.lookups,[['/api/cabinet/getAllCabinetList',{cabinetGroupID:1,heartbeat:1}]]);
  f.rollback=468500;
  await f.advance(35000);
  await f.advance(59995,true);
  await f.advance(120016,true);
  await f.advance(125000);
  assert.equal(f.devices.devices[0].lastHeartbeat,1797418980518);
  await f.advance(180038,true);
  await f.advance(180038+TTL-1);
  assert.deepEqual(f.calls,[]);
  await f.advance(180038+TTL);
  await f.advance(180038+TTL+50000);
  assert.equal(f.devices.devices[0].status,'offline');
  assert.deepEqual(f.calls,[expected('offline')]);
  await f.advance(180038+TTL+60000,true);
  assert.equal(f.devices.devices[0].status,'online');
  assert.deepEqual(f.calls,[expected('offline'),expected('online')]);
});

test('仅 Web 到 MQTT 断开不批量报离线，重连等待实时订阅和新包', async t => {
  const f=setup(t);
  await f.advance(0,true);
  f.health.connection(false);
  await f.advance(2*TTL);
  f.health.connection(true);
  f.ready=false;
  await f.advance(2*TTL+1000,true);
  assert.equal(f.health.view(mac).mqtt,false);
  f.ready=true;
  await f.advance(2*TTL+2000);
  assert.equal(f.health.view(mac).mqtt,false);
  await f.advance(2*TTL+3000,true);
  assert.equal(f.health.view(mac).mqtt,true);
  assert.deepEqual(f.calls,[]);
});

test('状态响应丢失后按最新心跳重新确认，离线重试不受回拨影响', async t => {
  const f=setup(t);
  await f.advance(0,true);
  f.lostResponse=true;
  await f.advance(TTL);
  assert.equal(f.devices.devices[0].status,'online');
  f.rollback=468500;
  await f.advance(TTL+29999);
  assert.deepEqual(f.calls,[expected('offline')]);
  await f.advance(TTL+30000);
  f.lostResponse=false;
  await f.advance(TTL+31000,true);
  assert.deepEqual(f.calls,[expected('offline'),expected('offline'),expected('online')]);
  await f.advance(TTL+70000);
  assert.equal(f.calls.length,3);
});

test('冷启动网络故障恢复后重查设备，无首包时按单调时间到期', async t => {
  const f=setup(t);
  f.noServer=true;
  await f.advance(0);
  assert.equal(f.devices.devices.length,0);
  f.noServer=false;
  await f.advance(59000);
  assert.equal(f.lookups.length,1);
  await f.advance(60000);
  assert.equal(f.lookups.length,2);
  f.rollback=468500;
  await f.advance(60000+TTL-1);
  assert.deepEqual(f.calls,[]);
  await f.advance(60000+TTL);
  assert.deepEqual(f.calls,[expected('offline')]);
});
