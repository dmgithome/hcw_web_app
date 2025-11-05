// NFC 解析工具函数
// 规则：从第7位字符开始截取8位（1基数），按16进制解析为十进制字符串
// 示例：020910AC9B78045203 -> 取 AC9B7804 -> 2895869956
export function transformNfcValueRule(raw: string | undefined | null): string | null {
  try {
    if (!raw || typeof raw !== 'string') return null;
    const src = raw.trim();
    if (src.length < 14) return null;
    const segment = src.substring(6, 14);
    if (!/^[0-9a-fA-F]{8}$/.test(segment)) return null;
    const num = parseInt(segment, 16);
    return String(num);
  } catch (e) {
    return null;
  }
}

