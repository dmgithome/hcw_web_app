/** 只接受后端版本接口的实际响应，避免把缓存或站点返回的 HTML 首页当成恢复。 */
export async function probeServer(base: string, timeoutMs: number, controller = new AbortController()) {
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`${base.replace(/\/+$/, '')}/api/v1/system/util/version`, {
      signal: controller.signal,
      cache: 'no-store'
    });
    if (!response.ok) return 'server-unreachable';
    const data = await response.json();
    return typeof data?.version === 'string' && data.version.trim() ? 'online' : 'server-unreachable';
  } catch {
    return controller.signal.aborted ? 'timeout' : 'server-unreachable';
  } finally {
    clearTimeout(timer);
  }
}
