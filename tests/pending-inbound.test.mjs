import assert from 'node:assert/strict';
import { partitionInbound, completeOrder, countUnits } from '../src/service/api/inbound-units.ts';
import { test } from 'node:test';
import { reserveBatch, scopeOf, terminalRejection } from '../src/service/api/inbound-pending.ts';
import { parseInboundReceipt } from '../src/service/api/inbound-receipt.ts';

const body = {
  userID: 3, bindingId: 1, type: 'hasOrder', timestamp: '2026-12-16 12:00:00', target_location_id: '2',
  items: Array.from({length: 531}, (_,i) => ({rfid: String(i), number: 1, code: '01'}))
};
test('重启后重试 531 行原单保留每个字段，同号变更拒绝', () => {
  const first = reserveBatch(undefined, body);
  const saved = JSON.parse(JSON.stringify(first));
  assert.match(saved.request_id, /^[0-9a-f]{32}$/);
  assert.deepEqual(reserveBatch(saved, {...body,timestamp:'later'}), first);
  assert.throws(() => reserveBatch(saved, {...body,bindingId:5}));
  assert.throws(() => reserveBatch(saved, {...body,items:body.items.slice(1)}));
  assert.throws(() => reserveBatch(undefined, {...body,items:[body.items[0],body.items[0]]}));
  const data = {accepted: body.items.slice(1).map(r=>r.rfid),rejected:[{rfid:'0',reason:'重复'}]};
  assert.deepEqual(parseInboundReceipt({status:207,request_id:saved.request_id,data}, first.request_id,body.items.map(r=>r.rfid)),data);
});
test('不跨用户、服务器或入库模式重放，不清理结果未知、串单或内容冲突的请求', () => {
  assert.equal(new Set([scopeOf('one',1,'hasOrder'),scopeOf('two',1,'hasOrder'),scopeOf('one',2,'hasOrder'),scopeOf('one',1,'noOrder')]).size,4);
  const rejection = {status:409, request_id:'original', message:'数量冲突', data:{committed:0}};
  assert.equal(terminalRejection(rejection,'original'),true);
  assert.equal(terminalRejection({...rejection, data:{committed:1}},'original'),false);
  assert.equal(terminalRejection({...rejection, message:'提交编号已用于其他内容'},'original'),false);
  assert.equal(terminalRejection(rejection,'other'),false);
  for(const status of [401,403,408,429,500,503]) assert.equal(terminalRejection({...rejection,status},'original'),false);
});

test('未入库已消耗可追溯，已全部核销的单据不参加扫码，混合单只按剩余明细验收', () => {
  const left = { rfid: 'L', number: 6 };
  const {active,consumed} = partitionInbound([
    { orderNo: 'A', children: [], consumedWithoutInbound: [{ rfid: 'a', number: 1 }, { rfid: 'b', number: 1 }] },
    { orderNo: 'B', children: [{children: [left]}], consumedWithoutInbound: [{rfid:'c',number:1}] },
    { orderNo: 'older', children: [{children: [{rfid:'old',number:1}]}] }
  ]);
  assert.deepEqual(active.map(order=>order.orderNo),['B','older']);
  assert.deepEqual(consumed.map(line=>line.orderNo),['A','A','B']);
  assert.equal(countUnits(consumed),3);
  const lines = active[0].children[0].children;
  assert.equal(countUnits(lines),6);
  assert.equal(completeOrder(lines,[left]),true);
  assert.equal(completeOrder(lines,[left,consumed[2]]),false);
});
