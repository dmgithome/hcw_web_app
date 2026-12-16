import assert from 'node:assert/strict';
import { test } from 'node:test';
import { execFileSync } from 'node:child_process';
import { generateKeyPairSync, sign } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { classifyUpdate, compareVersions, resolveBundleVersion, sameRelease, verifyManifest } from '../src/utils/ota-policy.ts';
import { parseInboundReceipt } from '../src/service/api/inbound-receipt.ts';

test('内置 Web 资源与 APK 版本独立，兼容已安装的旧日期版本', () => {
  const builtin = '0.10.5+20261214.9';
  const next = '0.10.5+20261214.10';
  assert.equal(resolveBundleVersion({ id: 'builtin', version: '1.0' }, builtin), builtin);
  assert.equal(resolveBundleVersion({ id: 'download', version: next }, builtin), next);
  assert.ok(compareVersions(next, builtin) > 0);
  assert.ok(compareVersions(next, '0.10.5+20261215.1') < 0);
  assert.equal(compareVersions('v1.0', '1.0.0'), 0);
});

test('从旧日期版升级到纯数字版本，不能降级或重复安装', () => {
  const old = '0.10.5+20261216.4';
  const next = { version: '0.10.6', minNativeVersion: '1.0.1' };
  assert.equal(classifyUpdate(old, '1.0.1', next), 'available');
  assert.equal(classifyUpdate(next.version, '1.0.1', next), 'current');
  assert.equal(classifyUpdate(next.version, '1.0.1', { ...next, version: old }), 'current');
  assert.ok(compareVersions('0.10.10', '0.10.9') > 0);
});

test('默认打包仅使用 package.json 版本，拒绝带日期的覆盖值', t => {
  const dir = mkdtempSync(join(tmpdir(), 'hcw-version-'));
  t.after(() => rmSync(dir, { recursive: true }));
  mkdirSync(join(dir, 'dist'));
  writeFileSync(join(dir, 'dist/index.html'), '<!doctype html>');
  const version = '0.10.7';
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ version }));
  const pack = env => execFileSync(process.execPath, [resolve('scripts/build-ota-bundle.mjs')], {
    cwd: dir, env, stdio: 'pipe'
  });
  pack({ GITHUB_RUN_ID: '12345' });
  const manifest = JSON.parse(readFileSync(join(dir, 'ota-dist/manifest.json'), 'utf8'));
  assert.equal(manifest.version, version);
  assert.equal(manifest.file, 'hcw_web_app-0.10.7.zip');
  for (const key of ['OTA_VERSION', 'VITE_APP_VERSION']) {
    assert.throws(() => pack({ [key]: '0.10.7+20261216.4' }), /Web 版本号/);
  }
});

test('打包保留版本号与更新说明，旧的强制更新参数不再生效', t => {
  const dir = mkdtempSync(join(tmpdir(), 'hcw-ota-'));
  t.after(() => rmSync(dir, { recursive: true }));
  mkdirSync(join(dir, 'dist'));
  writeFileSync(join(dir, 'dist/index.html'), '<!doctype html>');
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ version: '0.10.5' }));
  const notes = '登录页显示版本\n可稍后处理';
  const version = '0.10.6';
  execFileSync(process.execPath, [resolve('scripts/build-ota-bundle.mjs')], {
    cwd: dir, env: { OTA_VERSION: version, OTA_NOTES: notes, OTA_FORCE: 'true' }
  });
  const manifest = JSON.parse(readFileSync(join(dir, 'ota-dist/manifest.json'), 'utf8'));
  assert.equal(manifest.version, version);
  assert.equal(manifest.notes, notes);
  assert.equal(manifest.force, false);
});

test('构建脚本签名可用，拒绝缺失签名、篡改、错误应用和外部地址', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'hcw-manifest-'));
  t.after(() => rmSync(dir, { recursive: true }));
  const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const spki = publicKey.export({ type: 'spki', format: 'der' }).toString('base64');
  const manifest = {
    app: 'hcw_web_app', version: '0.10.5+20261214.10', minNativeVersion: '1.0', force: false,
    file: 'hcw_web_app-0.10.5+20261214.10.zip', size: 123, sha256: 'e'.repeat(64), notes: '升级测试'
  };
  const path = join(dir, 'latest.json');
  const unsigned = join(dir, 'manifest.json');
  writeFileSync(unsigned, JSON.stringify(manifest));
  const command = ['scripts/sign-manifest.mjs', unsigned, path];
  assert.throws(() => execFileSync(process.execPath, command, { env: { UPDATE_PUBLIC_KEY: spki }, stdio: 'pipe' }));
  assert.throws(() => readFileSync(path), { code: 'ENOENT' });
  execFileSync(process.execPath, command, {
    env: { UPDATE_PUBLIC_KEY: spki, UPDATE_SIGNING_KEY: privateKey.export({ type: 'pkcs8', format: 'pem' }) }
  });
  const signed = JSON.parse(readFileSync(path, 'utf8'));
  assert.deepEqual(await verifyManifest(signed, spki), manifest);
  await assert.rejects(verifyManifest(manifest, spki));
  await assert.rejects(verifyManifest({ ...signed, payload: signed.payload.replace('升级', '修改') }, spki));
  for (const change of [{ app: 'pda' }, { file: 'https://example.com/x.zip' }, { sha256: '' }]) {
    const payload = JSON.stringify({ ...manifest, ...change });
    const signature = sign('RSA-SHA256', Buffer.from(payload), privateKey).toString('base64');
    await assert.rejects(verifyManifest({ payload, signature }, spki));
  }
});

test('入库仅移除成功标签，残缺、重复、串单和业务错误均不清空', () => {
  const response = {
    request_id: 'req', status: 207, data: { accepted: ['A'], rejected: [{ rfid: 'B', reason: '已入库' }] }
  };
  const sent = ['A', 'B'];
  const { accepted } = parseInboundReceipt(response, 'req', sent);
  assert.deepEqual([...sent, 'C'].filter(tag => !accepted.includes(tag)), ['B', 'C']);
  for (const change of [{ request_id: 'other' }, { status: 400 }, { status: 200 },
    { data: { accepted: ['B'], rejected: response.data.rejected } }, { data: { accepted: [], rejected: response.data.rejected } }]) {
    assert.throws(() => parseInboundReceipt({ ...response, ...change }, 'req', sent));
  }
});

test('按真实件数和每个来源标签核对上架，拦下缺项、重复和待核对行', async () => {
  const { countUnits, completeOrder } = await import('../src/service/api/inbound-units.ts');
  const a = { rfid: 'A', number: 6 };
  const b = { rfid: 'B', number: 2 };
  assert.equal(countUnits([a, b]), 8);
  assert.equal(completeOrder([a], [a]), true);
  assert.equal(completeOrder([a, b], [b, a]), true);
  assert.equal(completeOrder([a], [{ ...a, number: 1 }]), false);
  assert.equal(completeOrder([a, b], [a, a]), false);
  assert.equal(completeOrder([a, b], [{ ...a, number: 8 }]), false);
  assert.equal(completeOrder([{ ...a, requiresReview: true }], [a]), false);
  assert.equal(completeOrder([a, b], [a]), false);
  assert.equal(completeOrder([], []), false);
});

test('业务空闲检查在安装及回退时生效，页面销毁后清理', async () => {
  const { registerUpdateBlocker, assertUpdateIdle } = await import('../src/utils/update-guard.ts');
  let busy = true;
  const remove = registerUpdateBlocker(() => busy);
  assert.throws(assertUpdateIdle);
  busy = false;
  assert.doesNotThrow(assertUpdateIdle);
  busy = true;
  remove();
  assert.doesNotThrow(assertUpdateIdle);
});

test('只提示新版本，强制标志不会跳过确认，旧包和同版不重装', () => {
  const next = {
    app: 'hcw_web_app', version: '0.10.5+20261215.6', minNativeVersion: '1.0.1',
    file: 'release.zip', size: 300, sha256: 'c'.repeat(64), force: true, notes: '更新说明'
  };
  assert.equal(classifyUpdate('0.10.5+20261215.5', '1.0.1', next), 'available');
  assert.equal(classifyUpdate('0.10.5+20261215.5', '1.0', next), 'requires-apk');
  assert.equal(classifyUpdate(next.version, '1.0.1', next), 'current');
  assert.equal(classifyUpdate('0.10.6', '1.0.1', next), 'current');
  assert.equal(sameRelease(next, { ...next }), true);
  for (const change of [{ notes: '修改说明' }, { minNativeVersion: '2.0' }, { file: 'swap.zip' },
    { size: 301 }, { sha256: 'b'.repeat(64) }, { force: false }]) {
    assert.equal(sameRelease(next, { ...next, ...change }), false);
  }
});
