import assert from 'node:assert/strict';
import { createServer as httpServer } from 'node:http';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createPinia } from 'pinia';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('../', import.meta.url));
const vite = await createServer({
  root, configFile: false, envFile: false,
  resolve: { alias: { '@': root + 'src', '~': root } },
  server: { middlewareMode: true, hmr: { server: httpServer() } }, optimizeDeps: { disabled: true }
});
after(() => vite.close());
const { useDriverHeartbeatStore, HEARTBEAT_TIMEOUT_MS: TTL } = await vite.ssrLoadModule('/src/store/modules/driver-heartbeat.ts');
const id = 'aabbcc001177';
function beat(store, timestamp, patch = {}, mac = id) {
  return store.receive({
    ReaderId: mac, Timestamp: timestamp, mqtt: { connected: true },
    mcnfc: { connected: true, activated: true }, xinlian: { connected: true }, ...patch
  }, 'device/connection/status/' + mac);
}
function start() {
  const h = useDriverHeartbeatStore(createPinia());
  h.connection(true);
  return h;
}

test('按接收时间判断心跳，快 470 秒不影响超时，恢复心跳后自动恢复', () => {
  const h = start();
  const d = Date.now() + 470000;
  const e = beat(h, d);
  h.tick(e.received + TTL - 1, e.wall + TTL - 1);
  assert.ok(h.view().mcnfc);
  h.tick(e.received + TTL, e.wall + TTL);
  assert.equal(h.view().message, '设备心跳超时');
  assert.ok(!h.view().mqtt && !h.view().mcnfc && !h.view().xinlian);
  assert.ok(h.connected);
  assert.equal(beat(h, d), undefined);
  beat(h, d + 1000);
  assert.ok(h.view().mqtt && h.view().mcnfc && h.view().xinlian);
});
test('App 掉线立即置灰，重连后等待新的心跳，旧值和重复时间不续期', () => {
  const h = start();
  const d = Date.now();
  beat(h, d);
  h.connection(false);
  assert.ok(!h.view().mqtt && !h.view().mcnfc);
  assert.equal(beat(h, d + 1), undefined);
  h.connection(true);
  assert.equal(beat(h, d), undefined);
  assert.equal(beat(h, d - 1), undefined);
  assert.equal(h.view().message, '等待设备心跳');
  beat(h, d + 2);
  assert.equal(h.view().message, '');
});
test('无首个心跳、页面休眠、时钟后拨仍能识别超时', () => {
  const h = start();
  h.tick(h.started, h.startedWall + TTL);
  assert.equal(h.view().message, '设备心跳超时');
  const e = beat(h, 123456);
  h.tick(e.received + TTL, e.wall - 500000);
  assert.ok(h.view().expired);
});
test('读卡器激活和真实连接分开，部分报告不沿用旧绿色状态', () => {
  const h = start();
  beat(h, 1);
  beat(h, 2, { mcnfc: { connected: true, mqttConnected: false } });
  assert.ok(!h.view().mcnfc && h.view().xinlian);
  beat(h, 3, { mcnfc: undefined, xinlian: { connected: true, activated: false } });
  assert.ok(!h.view().mcnfc && !h.view().xinlian);
  beat(h, 4, { mqtt: { connected: false } });
  assert.ok(!h.view().mqtt && !h.view().mcnfc && !h.view().xinlian);
});
test('主柜不能被别的读卡器心跳续期，忽略错误主题和无效数据', () => {
  const h = start();
  assert.equal(h.receive({}, 'device/connection/status/missing'), undefined);
  assert.equal(beat(h, 1, { ReaderId: 'other' }), undefined);
  assert.equal(beat(h, 2, { mqtt: { connected: 'false' } }), undefined);
  const a = beat(h, 3);
  assert.ok(h.view('AA:BB:CC:00:11:77').mqtt);
  beat(h, 4, {}, 'different');
  assert.ok(!h.view().mqtt && h.view('different').mqtt);
  h.tick(a.received + TTL, a.wall + TTL);
  assert.ok(!h.view(id).mqtt);
});

const { driverRecovery } = await vite.ssrLoadModule('/src/utils/mqtt/driver-recovery.ts');
function expire(h, seq=10, patch={}) {
  const e = beat(h, seq, {
    mqtt: { enabled:true, connected:true }, xinlian:{ activated:true, connected:true }, ...patch
  });
  h.tick(e.received + TTL, e.wall + TTL);
  return h.view();
}
test('空闲且超时才允许请求，等待中的并发检查、首轮已投递都不再重发，需新心跳恢复', async () => {
  const h = start();
  const calls = [];
  const check = driverRecovery(async flags => {
    calls.push(flags);
    await Promise.resolve();
    return { requested:true };
  });
  const run = (idle=true, connected=true, ms=h.now) => check(h.view(), idle, connected, ms);
  await run();
  expire(h);
  await run(false);
  await run(true,false);
  assert.equal(calls.length,0);
  await Promise.all([run(),run(),run()]);
  await run(true,true,h.now + 5*TTL);
  assert.deepEqual(calls,[{ nfc:true,rfid:true }]);
  assert.ok(h.view().timedOut);
  beat(h,11);
  await run();
  expire(h,12,{ xinlian:{ activated:false, connected:true } });
  await run();
  assert.deepEqual(calls[1],{ nfc:true,rfid:false });
});
test('未收到过心跳、配置不明、禁用设备、来源不明确以及网络断开均不触发重载', async () => {
  const h=start();
  let calls=0;
  const check = driverRecovery(async () => { calls++; return {requested:true}; });
  const run = () => check(h.view(),true,h.connected,h.now);
  h.tick(h.started+TTL,h.startedWall+TTL);
  await run();
  for (const [i,patch] of [
    {mqtt:{connected:true}}, {mqtt:{enabled:false,connected:false}},
    {mcnfc:undefined,xinlian:{activated:false,connected:false}}
  ].entries()) {
    expire(h,10+i,patch);
    await run();
  }
  beat(h,13,{},'another-reader');
  expire(h,14);
  await run();
  h.connection(false);
  await check(h.view(id),true,false,h.now);
  assert.equal(calls,0);
});
test('临时不可达时按 5、10、20 秒退避，旧壳不支持时停止尝试', async () => {
  const h=start();
  const status=expire(h);
  let calls=0;
  const check=driverRecovery(async () => {
    calls++;
    if (calls===1) throw Error('disconnected');
    return {requested:false,retry:calls<4};
  });
  for (const [now,n] of [[0,1],[4999,1],[5000,2],[14999,2],[15000,3],[34999,3],[35000,4],[999999,4]]) {
    await check(status,true,true,now);
    assert.equal(calls,n);
  }
});
test('实时订阅未确认时不判定驱动故障，也不强制重载设备', async () => {
  const h = start();
  expire(h);
  h.subscriptionsReady = false;
  assert.equal(h.view().message, '等待刷卡和心跳订阅');
  assert.equal(h.view().timedOut, false);
  h.subscriptionsReady = true;
  assert.equal(h.view().timedOut, true);
});

test('117 校时回拨 468.5 秒后接纳同机新心跳，拒绝旧时间线、重复、错序和其他设备的消息', () => {
  const h = start();
  const original = h.tick.bind(h);
  let ms = 0;
  const startWall = 1797419329002; // 19:08:49.002，校正前的驱动时钟
  const step = 468500;
  h.tick = () => original(ms, startWall + ms - (ms >= 35000 ? step : 0));
  h.connection(true);
  const first = beat(h, startWall);
  ms = 59995;
  assert.equal(beat(h, startWall + 1000), undefined);
  assert.equal(beat(h, startWall - 60000), undefined);
  assert.equal(beat(h, startWall), undefined);
  assert.equal(beat(h, undefined), undefined);
  assert.equal(beat(h, 1797418920497, { ReaderId: 'another' }), undefined);
  assert.equal(h.view(id).last.received, first.received);
  assert.ok(beat(h, 1797418920497));
  ms = 61000;
  assert.equal(beat(h, 1797418920497), undefined);
  assert.equal(beat(h, startWall), undefined);
  assert.equal(beat(h, startWall - 60000), undefined);
  assert.equal(beat(h, startWall + 60000), undefined);
  ms = 120016;
  assert.ok(beat(h, 1797418980518));
  ms = 125000;
  h.tick();
  assert.ok(h.view(id).mqtt && !h.view(id).timedOut);
  ms = 180038;
  assert.ok(beat(h, 1797419040540));
  ms += TTL;
  h.tick();
  assert.equal(h.view(id).timedOut, true);
  assert.equal(beat(h, startWall - 60000), undefined);
  assert.ok(beat(h, startWall + ms - step));
  assert.ok(h.view(id).mqtt);
  ms += 180000;
  assert.equal(beat(h, startWall + ms - step).beforeRollback, undefined);
});

test('回拨后重连需要实时订阅和相符的新时间戳，静默仍按单调时间超时', () => {
  const h = start();
  const original = h.tick.bind(h);
  const wall = 1797419329002;
  let ms = 0;
  h.tick = () => original(ms, wall + ms - (ms > 0 ? 468500 : 0));
  h.connection(true);
  beat(h, wall);
  ms = TTL;
  h.tick();
  assert.ok(h.view(id).timedOut);
  h.connection(false);
  assert.equal(beat(h, wall + ms - 468500), undefined);
  h.connection(true);
  h.subscriptionsReady = false;
  assert.equal(beat(h, wall + ms - 468500), undefined);
  h.subscriptionsReady = true;
  assert.equal(beat(h, wall - 1), undefined);
  assert.ok(beat(h, wall + ms - 468500));
  assert.equal(h.view(id).mqtt, true);
});

test('超时不解除旧包拦截，异机驱动单独对齐时钟后可恢复', () => {
  const h = start();
  const original = h.tick.bind(h);
  const wall = 1797419329002;
  let ms = 0;
  h.tick = () => original(ms, wall + ms);
  h.connection(true);
  beat(h, wall + 468500);
  ms = TTL;
  assert.equal(beat(h, wall + 400000), undefined);
  assert.equal(h.view(id).timedOut, true);
  assert.ok(beat(h, wall + ms));
  assert.equal(h.view(id).mqtt, true);
});
