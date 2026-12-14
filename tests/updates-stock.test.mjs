import assert from 'node:assert/strict';
import { test } from 'node:test';
import { execFileSync } from 'node:child_process';
import { generateKeyPairSync, sign } from 'node:crypto';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { compareVersions, resolveBundleVersion, verifyManifest } from '../src/utils/ota-policy.ts';
import { parseInboundReceipt } from '../src/service/api/inbound-receipt.ts';

test('内置 Web 资源与 APK 版本独立，按日期和数字构建序号比较', () => {
  const builtin = '0.10.5+20261214.9';
  const next = '0.10.5+20261214.10';
  assert.equal(resolveBundleVersion({ id: 'builtin', version: '1.0' }, builtin), builtin);
  assert.equal(resolveBundleVersion({ id: 'download', version: next }, builtin), next);
  assert.ok(compareVersions(next, builtin) > 0);
  assert.ok(compareVersions(next, '0.10.5+20261215.1') < 0);
  assert.equal(compareVersions('v1.0', '1.0.0'), 0);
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
