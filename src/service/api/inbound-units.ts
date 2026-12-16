import type { ApiWarehousingOrder } from '@/typings/stock';

interface Line {
  rfid: string;
  number: number;
  requiresReview?: boolean;
}

export function countUnits(items: Line[]): number {
  return items.reduce((sum, item) => sum + Number(item.number), 0);
}

// Compare the actual pending tags as well as units. The display total can also
// include completed lines and rows removed by an exclusion.
export function completeOrder(pending: Line[], scanned: Line[]): boolean {
  const expected = new Map(pending.map(item => [item.rfid, item]));
  if (!expected.size || expected.size !== pending.length || scanned.length !== pending.length) return false;
  return scanned.every(item => {
    const line = expected.get(item.rfid);
    const qty = Number(item.number);
    return Boolean(line && !line.requiresReview && Number.isSafeInteger(qty) && qty > 0 &&
      Number(line.number) === qty && expected.delete(item.rfid));
  });
}

// 已全部核销的订单只出现在明细中，不能再被勾选、扫描或移除。
export function partitionInbound(rows: ApiWarehousingOrder.Datum[]) {
  const active = rows.filter(order => order.children.some(group => group.children.length > 0));
  const consumed = rows.flatMap(order =>
    (order.consumedWithoutInbound || []).map(line => ({ ...line, orderNo: order.orderNo }))
  );
  return { active, consumed };
}
