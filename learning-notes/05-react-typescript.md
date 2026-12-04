# React + TypeScript 知识点

对应代码：`frontend/src/`，重点：
`pages/HomePage.tsx`、`hooks/useHealth.ts`、`components/HealthStatusCard.tsx`。

---

## 1. React 18 + TypeScript + Vite 的组合

**是什么**：

- React 负责组件与状态；
- TypeScript 提供静态类型检查；
- Vite 提供开发服务器与生产构建。

**本项目**：选择 React 18.3，而不是 19，是为了和 Ant Design 5 保持稳定兼容。

**为什么**：

- 脚手架阶段优先稳定；
- 类型检查能在构建前发现导入错误、未使用变量等问题。

**坑**：

- React 19 与部分 UI 库需要额外兼容补丁；
- `tsc --noEmit` 只做类型检查，不产出文件；产物由 Vite 生成。

---

## 2. 组件树与职责

```text
main.tsx
└── ConfigProvider (AntD)
    └── App
        └── RouterProvider
            └── MainLayout
                ├── Header
                ├── Outlet → HomePage
                │             ├── HealthStatusCard
                │             │     └── useHealth
                │             └── 规划列表
                └── Footer
```

**原则**：

- `pages/` 负责“页面组合”；
- `components/` 负责可复用展示/交互；
- `hooks/` 负责数据与状态；
- `services/` 负责 HTTP；
- 组件不直接写 Axios。

**为什么**：页面改版时不动请求逻辑，接口变更时不动展示组件。

---

## 3. `useState`：加载、数据、错误三态

**本项目**：

```ts
const [data, setData] = useState<HealthResponse | null>(null)
const [loading, setLoading] = useState(true)
const [error, setError] = useState<string | null>(null)
```

**为什么**：

- UI 需要明确区分“加载中 / 成功 / 失败”；
- 不要用一个 `status` 字符串同时表达数据和错误，容易漏分支；
- 初始 `loading=true` 避免首屏闪现“失败”。

**坑**：

- 请求失败时要把 `data` 清空，否则可能显示旧数据；
- 多个请求并发时，后返回的旧请求可能覆盖新结果。

---

## 4. `useEffect` 与依赖数组

**本项目**：

```ts
useEffect(() => {
  void refresh()
}, [refresh])
```

`refresh` 用 `useCallback` 包裹，依赖为空，所以只创建一次。

**为什么**：

- 挂载后自动请求一次；
- 依赖数组决定副作用何时重跑；
- `void` 明确表示“不等待 Promise”，避免 lint 误判。

**坑**：

- 依赖漏写会导致闭包拿到旧值；
- 依赖多写会导致重复请求；
- React 18 StrictMode 在开发环境会故意执行两次 effect，用来暴露清理问题；
  生产环境不会双执行。

---

## 5. `useCallback`：稳定函数引用

```ts
const refresh = useCallback(async () => {
  ...
}, [])
```

**为什么**：

- 让 `useEffect` 的依赖稳定；
- 把函数传给子组件时可减少无意义重渲染。

**坑**：

- 如果回调里用到外部变量，必须写进依赖，否则会捕获旧值；
- 不要为了“优化”给所有函数都加 `useCallback`，先保证正确。

---

## 6. `useRef`：请求竞态保护

**是什么**：`useRef` 的值在组件重渲染之间保持不变，修改它不会触发渲染。

**本项目**：

```ts
const requestId = useRef(0)

const current = ++requestId.current
...
if (current === requestId.current) setData(response)
```

**为什么**：

- 用户连续点“重新检测”时，旧请求可能后返回；
- 只接受“最新一次请求”的结果，避免 UI 回退；
- 也减少组件卸载后 setState 的风险。

**坑**：

- `useRef` 不是响应式数据，不要用它驱动渲染；
- 更彻底的方案是 `AbortController` 取消旧请求，后续可加。

---

## 7. 自定义 Hook 的边界

**是什么**：`useHealth` 把“请求 + 三态 + 刷新”封装起来。

**为什么**：

- 页面只关心 `data/loading/error/refresh`；
- 以后多个页面需要健康状态时可直接复用；
- 测试 Hook 比测试页面更容易。

**坑**：

- Hook 只能在组件/Hook 顶层调用；
- Hook 不要直接渲染 UI，应返回数据与操作。

---

## 8. TypeScript：interface、泛型、`import type`

**本项目**：

```ts
export interface ApiResponse<T> {
  code: number
  message: string
  data: T
}

export interface HealthData {
  status: string
}

export type HealthResponse = ApiResponse<HealthData>
```

```ts
import type { HealthResponse } from '../types/api'
```

**为什么**：

- 泛型复用响应信封；
- `import type` 只导入类型，构建时会被擦除，避免运行时依赖；
- 前后端共享同一套字段名，减少拼写错误。

**坑**：

- 后端改了字段，前端类型不会自动同步，需要手动维护契约；
- `any` 会绕过检查，尽量用具体类型；
- 联合类型要处理所有分支。

---

## 9. `tsconfig` 与严格模式

**本项目**关键项：

```json
{
  "strict": true,
  "noUnusedLocals": true,
  "noUnusedParameters": true,
  "noEmit": true,
  "jsx": "react-jsx",
  "moduleResolution": "Bundler"
}
```

**为什么**：

- `strict` 打开空值、隐式 any 等检查；
- `noUnusedLocals` 能抓出残留导入；
- `noEmit` 交给 Vite 输出；
- `react-jsx` 不要求每个文件 `import React`。

**真实踩坑**：

- 曾从 `antd` 直接导入 `Text`（实际在 `Typography.Text`），
  类型检查会报“没有导出成员”；
- 类型文件里重复定义/导入同名接口，也会报重复标识符；
- 构建脚本用 `tsc --noEmit && vite build`，类型错误会阻止产物生成。

---

## 10. 错误信息如何呈现

**本项目**：

- Axios 错误分三类：有响应、超时、无响应；
- 有响应时显示 `HTTP 状态码 + 响应体`；
- 超时提示检查后端；
- 无响应提示 8000 端口。

**为什么**：

- 用户/开发者能快速判断是网络、服务还是接口错误；
- 失败状态不是 `console.log` 完事，要在 UI 中可见。

**坑**：

- 代理返回 500 时响应体可能是空字符串，提示会显示 `HTTP 500 · `；
- 不要把完整后端堆栈展示给最终用户。

---

## 本篇自测汇总

1. 为什么 `loading` 初始值设为 `true`？
2. `useEffect` 的依赖数组写错会发生什么？
3. 为什么用 `requestId` 而不是只看 `await` 的顺序？
4. `import type` 和普通 import 的差别是什么？
5. `tsc --noEmit` 与 `vite build` 各自负责什么？