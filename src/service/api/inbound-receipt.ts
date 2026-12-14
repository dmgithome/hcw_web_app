export interface InboundReceipt {
  accepted: string[];
  rejected: { rfid: string; reason: string }[];
}

/** 只有覆盖整次请求、每个标签只出现一次的回执才能用于移除本地扫描项。 */
export function parseInboundReceipt(raw: unknown, requestId: string, sent: string[]): InboundReceipt {
  const receipt = raw as { status: number; request_id: string; data: InboundReceipt; message?: string };
  const pending = new Set(sent);
  const data = receipt?.data;
  if (receipt?.status !== 200 && receipt?.status !== 207) {
    throw new Error(receipt?.message || '未取得入库回执，请核对库存');
  }
  if (
    !requestId || receipt.request_id !== requestId || !pending.size || pending.size !== sent.length ||
    !Array.isArray(data?.accepted) || !Array.isArray(data?.rejected) ||
    (receipt.status === 207) !== (data.rejected.length > 0) ||
    !data.accepted.every(tag => pending.delete(tag)) ||
    !data.rejected.every(row => typeof row?.reason === 'string' && pending.delete(row.rfid)) ||
    pending.size
  ) {
    throw new Error('入库回执与提交的标签不匹配，已保留扫描记录，请核对库存');
  }
  return data;
}

export function inboundSummary({ accepted, rejected }: InboundReceipt) {
  const reasons = rejected.map(row => row.rfid + '（' + row.reason + '）');
  return '入库成功 ' + accepted.length + ' 件' +
    (reasons.length ? '，待核对 ' + reasons.length + ' 件：' + reasons.join('、') : '');
}
