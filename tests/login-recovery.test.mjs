import assert from 'node:assert/strict';
import { after, beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createPinia } from 'pinia';
import { createServer } from 'vite';
import { effectScope, nextTick, ref } from 'vue';

// 通过项目自带的 Vite 加载实际 Pinia 和登录页逻辑，不启动 Web 监听或连接设备。
const root = fileURLToPath(new URL('../', import.meta.url));
const vite = await createServer({
  root, configFile: false, envFile: false,
  resolve: { alias: { '@': root + 'src', '~': root } },
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { disabled: true }
});
after(() => vite.close());
const { useNetworkStore } = await vite.ssrLoadModule('/src/store/modules/network/index.ts');
const { setRequestBaseURL } = await vite.ssrLoadModule('/src/service/request/base-url.ts');
const { useLoginRecovery } = await vite.ssrLoadModule('/src/views/_builtin/login/use-login-recovery.ts');
const base = 'http://127.0.0.1:5099';
const online = () => Response.json({ engine: 'yao', version: '0.10.4' });
let network;
after(() => { delete globalThis.window; });
beforeEach(() => {
  globalThis.window = { navigator: { onLine: true }, setTimeout, clearTimeout };
  setRequestBaseURL(base + '/');
  network = useNetworkStore(createPinia());
});

test('登录页断线后只查当前地址的版本，恢复后停止，不重发登录', async t => {
  const visibility = ref('visible');
  const scope = effectScope();
  t.after(() => scope.stop());
  scope.run(() => useLoginRecovery(network, visibility));
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    requests.push([url, options.method ?? 'GET', options.cache]);
    if (requests.length === 1) throw new Error('server stopped');
    return online();
  });
  const timers = t.mock.method(window, 'setTimeout', () => 42);
  t.mock.method(window, 'clearTimeout', () => {});
  assert.equal((await network.retryConnectivity()).status, 'server-unreachable');
  await nextTick();
  assert.equal(network.isOffline, true);
  assert.equal(timers.mock.callCount(), 1);
  const [check, delay] = timers.mock.calls[0].arguments;
  assert.equal(delay, 2000);
  check();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(network.isOnline, true);
  assert.equal(timers.mock.callCount(), 1);
  assert.deepEqual(requests, Array(2).fill([base + '/api/v1/system/util/version', 'GET', 'no-store']));
});

test('手动和自动重试合并，迟到的探测失败不能覆盖已成功的登录请求', async t => {
  network.markOffline('server');
  const response = Promise.withResolvers();
  const fetch = t.mock.method(globalThis, 'fetch', () => response.promise);
  const first = network.retryConnectivity();
  const second = network.retryConnectivity();
  assert.equal(fetch.mock.callCount(), 1);
  network.markOnline();
  response.reject(new Error('stale'));
  assert.ok((await first).success && (await second).success);
  assert.ok(network.isOnline && !network.retrying);
});

test('不接受静态首页或其他服务器的旧结果，浏览器断网时不发请求', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response('<html>app</html>'));
  assert.equal((await network.retryConnectivity()).status, 'server-unreachable');
  assert.equal(fetch.mock.callCount(), 1);
  fetch.mock.mockImplementation(online);
  const old = network.retryConnectivity();
  setRequestBaseURL('http://127.0.0.1:5999');
  await old;
  assert.equal(network.isOffline, true);
  window.navigator.onLine = false;
  assert.equal((await network.retryConnectivity()).status, 'network-offline');
  assert.equal(fetch.mock.callCount(), 2);
});

test('隐藏登录页或离开页面清除重试，回到前台立即复查', async t => {
  const visibility = ref('visible');
  const scope = effectScope();
  const scheduled = new Set();
  const timers = t.mock.method(window, 'setTimeout', callback => {
    scheduled.add(callback);
    return callback;
  });
  t.mock.method(window, 'clearTimeout', callback => scheduled.delete(callback));
  scope.run(() => useLoginRecovery(network, visibility));
  network.markOffline('server');
  await nextTick();
  visibility.value = 'hidden';
  await nextTick();
  assert.equal(scheduled.size, 0);
  assert.equal(timers.mock.callCount(), 1);
  visibility.value = 'visible';
  await nextTick();
  assert.equal(timers.mock.calls.at(-1).arguments[1], 0);
  scope.stop();
  assert.equal(scheduled.size, 0);
});
