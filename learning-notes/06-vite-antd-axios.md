# Vite / Ant Design / Axios 知识点

对应文件：`frontend/vite.config.ts`、`src/main.tsx`、
`src/services/http.ts`、`src/components/HealthStatusCard.tsx`。

---

## 1. Vite 开发服务器

**是什么**：Vite 在开发时用原生 ESM 提供源码，按需编译，启动很快；
生产构建用 Rollup 打包。

**本项目**：

```ts
export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
})
```

**为什么**：

- 端口固定，前后端联调地址可预期；
- 绑定 `127.0.0.1` 避免开发机暴露到局域网。

**坑**：

- 端口被占用时 Vite 会自动换端口，脚本/文档里的地址就对不上；
- `host: true` 才会监听所有网卡。

---

## 2. 开发代理 `/api`：绕开浏览器跨域

**本项目**：

```ts
proxy: {
  '/api': {
    target: 'http://127.0.0.1:8000',
    changeOrigin: true,
  },
},
```

前端请求 `/api/v1/health` 时：

```text
Browser → http://127.0.0.1:5173/api/v1/health
        → Vite 代理 → http://127.0.0.1:8000/api/v1/health
```

**为什么**：

- 浏览器看到的是同源（5173），不会触发 CORS 预检；
- 前端代码不用写死后端地址；
- `changeOrigin` 会把 Host 头改成目标地址，部分服务端需要。

**坑**：

- 代理只在 `npm run dev` 生效，生产构建不会带代理；
- 生产需要网关/Nginx 转发，或设置 `VITE_API_BASE_URL` 指向完整后端地址；
- 代理目标写错会返回 500/504，而不是 CORS 错误。

---

## 3. 环境变量：只有 `VITE_` 前缀会进前端

**本项目**：

```ts
const baseURL = import.meta.env.VITE_API_BASE_URL ?? '/api/v1'
```

```ini
# frontend/.env.example
VITE_API_BASE_URL=http://127.0.0.1:8000/api/v1
```

**为什么**：

- 默认 `/api/v1` 走代理，开箱即用；
- 部署时显式指定完整地址；
- Vite 只把 `VITE_` 开头的变量注入客户端。

**坑**：

- 任何 `VITE_` 变量都会被用户看到，**绝不能放数据库密码/API Key**；
- 改 `.env` 后要重启 dev server；
- `.env.local` 优先级更高，适合个人覆盖。

---

## 4. 构建与类型检查

**本项目**：

```json
"build": "tsc --noEmit && vite build"
```

**为什么**：

- 先做全量类型检查，再打包；
- 类型失败时不产出“看似成功”的 dist；
- 部署流水线更容易发现错误。

**实际产物**：

- JS 约 804KB（gzip 264KB），主要来自 Ant Design；
- Vite 提示超过 500KB，可后续用 `manualChunks` 或路由级懒加载拆分。

**坑**：

- AntD 全量引入体积大；脚手架阶段可接受，后续按需拆；
- `dist/` 应进 `.gitignore`，部署时重新构建。

---

## 5. Ant Design 5 的全局配置

**本项目** `main.tsx`：

```tsx
<ConfigProvider
  locale={zhCN}
  theme={{
    token: {
      colorPrimary: '#111827',
      borderRadius: 12,
      fontFamily: '...',
    },
  }}
>
  <AntApp>
    <App />
  </AntApp>
</ConfigProvider>
```

**为什么**：

- `locale` 让分页、空状态等文案为中文；
- `token` 统一主色、圆角、字体；
- `App` 组件提供 message/notification 等上下文（本项目暂未用到）。

**坑**：

- 必须引入 `antd/dist/reset.css`，否则默认样式会干扰；
- 旧版的 `bordered` 属性在新版可能标记为 deprecated，后续可改 `variant`；
- 主题 token 不是 CSS 变量，跨组件样式仍建议用 AntD 组件。

---

## 6. 页面布局组件

**本项目用到**：

| 组件 | 用途 |
|---|---|
| `Row` / `Col` | 响应式栅格：`xs=24`、`md=15/9` |
| `Flex` | 一维对齐与间距 |
| `Card` | 卡片容器 |
| `Alert` | 成功/失败状态 |
| `Spin` | 加载态 |
| `Tag` | 状态标签 |
| `Typography` | 标题、段落、代码样式 |

**为什么**：

- 少写自定义 CSS；
- 响应式断点统一；
- 视觉风格一致。

**坑**：

- `Row` 的 `gutter` 与 `Col` 的 padding 会叠加，注意宽度；
- AntD 的 CSS-in-JS 会生成 `css-dev-only` 类名，生产构建后不同。

---

## 7. Axios 实例：统一 baseURL 与超时

**本项目**：

```ts
const baseURL = import.meta.env.VITE_API_BASE_URL ?? '/api/v1'

export const http = axios.create({
  baseURL,
  timeout: 8000,
  headers: { Accept: 'application/json' },
})
```

**为什么**：

- 所有请求共享 baseURL、超时、请求头；
- 后续可在这里加 token 拦截器、统一错误提示；
- 8 秒超时避免请求一直挂着。

**坑**：

- `timeout` 是毫秒；
- 上传大文件时 8 秒不够，需要单独配置或取消超时；
- 不要在多个文件里各自 `axios.create`。

---

## 8. 错误分支：`isAxiosError`

**本项目**：

```ts
if (axios.isAxiosError(error)) {
  if (error.response) {
    return `HTTP ${error.response.status} · ...`
  }
  if (error.code === 'ECONNABORTED') {
    return '请求超时，请确认后端已启动。'
  }
  return `无法连接后端（${error.message}）...`
}
```

**三个分支**：

1. 有响应：服务器回了 4xx/5xx；
2. 超时：`ECONNABORTED`；
3. 无响应：网络断开、端口未监听。

**为什么**：

- 不同原因给不同提示，排查更快；
- 不是所有错误都该显示“网络错误”。

**坑**：

- 代理返回 500 时，`error.response.data` 可能为空字符串，提示会是 `HTTP 500 · `；
- 后端业务错误若返回 200 + `code!=200`，需要额外判断（本项目健康检查不涉及）。

---

## 9. 端到端验证方式（本项目实际做过）

1. 启动后端 8000、前端 5173；
2. 用无头浏览器打开前端，等待页面渲染；
3. 检查 DOM 中出现“连接成功”；
4. 停掉后端，再打开页面，检查出现“连接失败 / HTTP 500”；
5. 用 `curl` 检查 Vite 代理与后端直连的 JSON 一致。

**为什么**：

- 只测 `curl` 不能证明 React 真的渲染了；
- 只测页面不能证明失败分支；
- 成功 + 失败两条路径都验证，才算联调完成。

**坑**：

- 无头浏览器需要给足等待时间（fetch + 渲染）；
- 不要让代理缓存旧响应；
- DOM 检查要匹配实际中文文案。

---

## 本篇自测汇总

1. 为什么开发时用 Vite 代理，而不是让浏览器直接请求 8000？
2. `VITE_` 变量为什么不能放密钥？
3. `timeout` 与后端超时有什么区别？
4. Axios 的三种错误分支分别怎么判断？
5. 为什么生产构建不会自动带开发代理？