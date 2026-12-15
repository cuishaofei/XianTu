/**
 * 开发服务器模型请求代理。
 *
 * `npm run serve` 时第三方模型接口统一走同源 `/__model_proxy__`，由 webpack-dev-server 转发，
 * 从而绕过浏览器 CORS 限制；生产构建保持直连，不改变原有行为。
 * 代理路径需与 webpack/ModelProxyMiddleware.js 中的 MODEL_PROXY_PATH 保持一致。
 */
export const MODEL_PROXY_PATH = '/__model_proxy__';

declare const __MODEL_PROXY_ENABLED__: boolean;

export function isModelProxyEnabled(): boolean {
  return typeof __MODEL_PROXY_ENABLED__ !== 'undefined' && __MODEL_PROXY_ENABLED__;
}

/**
 * 把外部 http(s) 地址包装成开发服务器同源代理地址。
 * 非开发服务器、相对路径、同源地址原样返回。
 */
export function throughModelProxy(rawUrl: string): string {
  const url = (rawUrl || '').trim();
  if (!url || !isModelProxyEnabled()) return rawUrl;
  if (!/^https?:\/\//i.test(url)) return rawUrl;

  try {
    const target = new URL(url, window.location.href);
    if (target.origin === window.location.origin) return rawUrl;
  } catch {
    return rawUrl;
  }

  return `${MODEL_PROXY_PATH}?url=${encodeURIComponent(url)}`;
}
