export interface ServerAddressValidation {
  valid: boolean;
  message?: string;
}

/**
 * 校验服务器地址。允许为空（表示使用默认配置）。
 */
export function validateServerAddress(address: string | null | undefined): ServerAddressValidation {
  if (!address || !address.trim()) {
    return { valid: true };
  }

  const value = address.trim();

  const urlPattern = /^https?:\/\/[\w.-]+(?::\d+)?(?:\/[^\s]*)?$/i;
  if (!urlPattern.test(value)) {
    return {
      valid: false,
      message: '服务器地址格式不正确，请使用 http:// 或 https:// 开头'
    };
  }

  const hasPort = /:\d+/.test(value);
  if (!hasPort) {
    return {
      valid: false,
      message: '建议包含端口号，例如: http://192.168.1.100:5099'
    };
  }

  return { valid: true };
}
