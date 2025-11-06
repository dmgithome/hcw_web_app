// 仅两种合规格式会被规范化，其余原样返回
// 格式A: 000000 + 18位数字 -> 去掉前6个0
// 格式B: 18位数字 + 00    -> 去掉末尾2个0

export function normalizeEpc(raw: unknown): string {
  const s = String(raw ?? '');
  const mA = /^0{6}(\d{18})$/.exec(s);
  if (mA) return mA[1];
  const mB = /^(\d{18})00$/.exec(s);
  if (mB) return mB[1];
  return s; // 其它不合规：原样返回（不trim/不补齐/不截断）
}

