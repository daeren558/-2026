import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// 律助理 · Vite 配置
// 构建产物输出到项目根目录的 dist/（Tauri 的 frontendDist 与 Capacitor 的 webDir 都指向它）。
//
// 本地模型直连与浏览器跨域：
// 模型服务（Splash / llama-server）在 127.0.0.1:8000 上跑，curl 能通，
// 但浏览器从 http://127.0.0.1:5173 直接 fetch 它会被 CORS 拦住（服务端不返回
// 跨域头，Safari 只报 Load failed）。所以开发模式（npm run dev）下，
// 本机地址改走 Vite 开发服务器的同源代理 /local-model-*，由 Node 端转发
// 给模型服务，浏览器不再跨域；POST 的 OPTIONS 预请求由下面的中间件直接回 204。
// 另外注意：Splash 会校验请求里的 Origin，浏览器发来的 5173 会被它
// 以 403 拒绝（"Origin http://127.0.0.1:5173 is not allowed"），
// 所以代理转发时把 Origin 头去掉，让请求看起来和 curl 一样。
// 打包后的 Tauri / Capacitor 不走 Vite 开发服务器，保持直连。
const localModelCors: Plugin = {
  name: 'local-model-cors',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      if (req.url?.startsWith('/local-model') && req.method === 'OPTIONS') {
        res.writeHead(204, {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization',
          'Access-Control-Max-Age': '86400',
        });
        res.end();
        return;
      }
      next();
    });
  },
};

// 转发给模型服务前去掉浏览器自带的 Origin 头，免得 Splash 以 403 拒绝。
// （写成内联回调，让 TS 按 Vite 自带的类型推断参数，不手写类型。）

export default defineConfig({
  plugins: [react(), localModelCors],
  server: {
    port: 5173,
    host: '127.0.0.1',
    proxy: {
      // 本机回环地址：http://127.0.0.1:8000/v1
      '/local-model-loopback': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/local-model-loopback/, ''),
        configure: (proxy) => {
          proxy.on('proxyReq', (proxyReq) => {
            proxyReq.removeHeader('origin');
          });
        },
      },
      // 本机局域网地址：http://192.168.43.4:8000/v1
      '/local-model-lan': {
        target: 'http://192.168.43.4:8000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/local-model-lan/, ''),
        configure: (proxy) => {
          proxy.on('proxyReq', (proxyReq) => {
            proxyReq.removeHeader('origin');
          });
        },
      },
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false,
  },
});
