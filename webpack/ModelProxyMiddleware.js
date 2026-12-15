/**
 * 开发服务器通用模型反向代理。
 *
 * 浏览器直连第三方模型 API（OpenAI / Claude / Gemini / 中转站等）会被 CORS 拦截。
 * 这里把 `/__model_proxy__?url=<encodeURIComponent(目标地址)>` 的请求在 Node 侧转发到真实上游，
 * 响应原样回传（包括 SSE 流式响应），前端只需以同源相对路径请求即可。
 * 仅用于 `npm run serve` 的本地开发，不参与生产构建。
 */
import http from 'node:http';
import https from 'node:https';

export const MODEL_PROXY_PATH = '/__model_proxy__';

const ALLOWED_PROTOCOLS = new Set(['http:', 'https:']);

/** RFC 7230 逐跳头，转发时不能透传 */
const HOP_BY_HOP_HEADERS = new Set([
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
]);

/** 浏览器侧来源相关头，避免上游按跨域请求拒绝 */
const BROWSER_ONLY_REQUEST_HEADERS = new Set([
  'host',
  'origin',
  'referer',
  'sec-fetch-dest',
  'sec-fetch-mode',
  'sec-fetch-site',
  'sec-fetch-user',
]);

function sendProxyError(res, statusCode, message) {
  if (res.headersSent) {
    res.destroy();
    return;
  }
  const body = JSON.stringify({ error: { message, type: 'model_proxy_error' } });
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Length', Buffer.byteLength(body));
  res.end(body);
}

function buildRequestHeaders(req, target) {
  const headers = {};
  for (const [name, value] of Object.entries(req.headers)) {
    if (value === undefined) continue;
    const lower = name.toLowerCase();
    if (HOP_BY_HOP_HEADERS.has(lower) || BROWSER_ONLY_REQUEST_HEADERS.has(lower)) continue;
    headers[lower] = value;
  }
  headers.host = target.host;
  return headers;
}

function writeUpstreamResponse(res, proxyRes) {
  const statusCode = proxyRes.statusCode || 502;
  const headers = proxyRes.headers || {};
  for (const [name, value] of Object.entries(headers)) {
    if (value === undefined) continue;
    if (HOP_BY_HOP_HEADERS.has(name.toLowerCase())) continue;
    res.setHeader(name, value);
  }

  const contentType = String(headers['content-type'] || '').toLowerCase();
  if (contentType.includes('text/event-stream')) {
    // 阻止开发服务器压缩中间件缓冲 SSE，保证前端逐块收到内容
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('X-Accel-Buffering', 'no');
  }

  res.writeHead(statusCode);
  if (typeof res.flushHeaders === 'function') res.flushHeaders();
  proxyRes.pipe(res);
}

export function createModelProxyMiddleware() {
  return function modelProxyMiddleware(req, res, next) {
    if (typeof req.url !== 'string' || !req.url.startsWith(MODEL_PROXY_PATH)) {
      next();
      return;
    }

    let incomingUrl;
    try {
      incomingUrl = new URL(req.url, 'http://localhost');
    } catch {
      sendProxyError(res, 400, '代理请求地址无效');
      return;
    }
    if (incomingUrl.pathname !== MODEL_PROXY_PATH) {
      next();
      return;
    }

    const rawTarget = incomingUrl.searchParams.get('url') || '';
    let target;
    try {
      target = new URL(rawTarget);
    } catch {
      sendProxyError(res, 400, '缺少有效的目标地址');
      return;
    }
    if (!ALLOWED_PROTOCOLS.has(target.protocol)) {
      sendProxyError(res, 400, '仅支持代理 http/https 地址');
      return;
    }

    const transport = target.protocol === 'https:' ? https : http;
    const requestHeaders = buildRequestHeaders(req, target);
    // 日志不打印 query，避免 Gemini 等把 key 拼在查询参数里的密钥落到终端
    const logTarget = `${target.origin}${target.pathname}`;

    console.log(`[模型代理] ${req.method} ${logTarget}`);

    let proxyReq;
    try {
      proxyReq = transport.request(
        target,
        { method: req.method, headers: requestHeaders },
        (proxyRes) => {
          writeUpstreamResponse(res, proxyRes);
        },
      );
    } catch (error) {
      console.error(`[模型代理] 创建请求失败 ${logTarget}:`, error.message);
      sendProxyError(res, 502, `代理请求失败: ${error.message}`);
      return;
    }

    proxyReq.on('error', (error) => {
      console.error(`[模型代理] 请求失败 ${logTarget}:`, error.message);
      sendProxyError(res, 502, `无法连接上游服务: ${error.message}`);
    });

    res.on('close', () => {
      if (!res.writableEnded) proxyReq.destroy();
    });

    req.on('error', (error) => {
      console.error(`[模型代理] 读取请求体失败 ${logTarget}:`, error.message);
      proxyReq.destroy();
    });

    req.pipe(proxyReq);
  };
}
