# 系统架构

## 1. 总体形态

SpeakUp 当前采用 **前后端分离的模块化单体（Modular Monolith）**：

- 前端是独立的 React SPA，通过 HTTP/JSON 调用后端。
- 后端是一个 FastAPI 进程，内部按职责分层，未来按业务模块拆分目录。
- 只使用一个 MySQL 数据库，不引入微服务、消息队列、Redis 等基础设施。

```
Browser
  │  HTTP / JSON
  ▼
React SPA (Vite, :5173)
  │  /api/v1/*（开发时由 Vite 代理）
  ▼
FastAPI (Uvicorn, :8000)
  ├── api/v1/endpoints   路由与参数校验
  ├── core               配置 / 统一响应 / 异常处理
  ├── services           业务编排（后续）
  ├── models             ORM 模型（后续）
  └── db                 Engine / Session / Base
  │  mysql+pymysql
  ▼
MySQL 8 (utf8mb4)
```

## 2. 前端分层

| 目录 | 职责 |
|---|---|
| `pages/` | 页面级组件，组合布局与业务组件 |
| `layouts/` | 全站骨架（Header / Content / Footer / Outlet） |
| `components/` | 可复用展示组件，不直接发请求 |
| `hooks/` | 数据获取与交互状态（如 `useHealth`） |
| `services/` | Axios 实例与 API 函数，唯一发请求的地方 |
| `routes/` | 路由表，集中管理 URL |
| `types/` | 跨模块共享的 TypeScript 类型 |
| `utils/` | 无副作用的纯工具函数 |
| `assets/` | 图片、字体等静态资源 |

数据流：

```
Page / Component
   → Hook
      → Service (Axios)
         → Vite Proxy / API Gateway
            → FastAPI
```

组件不直接写 `axios.get`，统一通过 `services/`，便于未来替换鉴权、重试、错误提示。

## 3. 后端分层

| 目录 | 职责 | 当前状态 |
|---|---|---|
| `app/api/v1/endpoints/` | 路由、依赖注入、请求/响应模型 | 健康检查 |
| `app/core/` | 配置、统一响应、异常处理器 | 已完成 |
| `app/db/` | Engine、Session、Declarative Base、连接测试 | 已完成 |
| `app/models/` | SQLAlchemy ORM 模型 | 预留 |
| `app/schemas/` | Pydantic 请求/响应模型 | 预留 |
| `app/services/` | 业务逻辑、事务编排 | 预留 |
| `app/modules/` | 按业务域组织的模块（auth / speech / analysis / billing） | 预留 |
| `app/utils/` | 通用工具 | 预留 |

### 请求生命周期（以健康检查为例）

1. `app/main.py` 挂载 `api_router`，前缀来自 `API_V1_PREFIX`。
2. `GET /api/v1/health` 命中 `endpoints/health.py`。
3. 路由返回 `ApiResponse[HealthData]`。
4. FastAPI 用 Pydantic 序列化，得到统一结构：

```json
{ "code": 200, "message": "SpeakUp backend is running", "data": { "status": "healthy" } }
```

## 4. 统一响应与异常

所有接口使用同一信封：

```python
class ApiResponse(BaseModel, Generic[T]):
    code: int = 200
    message: str = "success"
    data: T | None = None
```

异常统一由 `core/exception_handlers.py` 转换：

| 异常 | HTTP 状态 | `code` |
|---|---|---|
| `AppException` | 自定义（默认 400） | 自定义 |
| `RequestValidationError` | 422 | 422 |
| `HTTPException`（含 404） | 原状态码 | 原状态码 |
| 未捕获异常 | 500 | 500 |

这样前端只需要处理一种响应结构。

## 5. 配置与跨域

- 配置集中在 `app/core/config.py`，基于 `pydantic-settings`。
- 读取顺序：进程环境变量 > 根目录 `.env` > 字段默认值。
- `DATABASE_URL` 优先级高于 `MYSQL_*` 组合。
- CORS 白名单来自 `CORS_ORIGINS`，默认允许本地 Vite（5173）。

## 6. 数据库访问

```
endpoint → Depends(get_db) → Session → ORM/Repository（后续）
```

- Engine 设置了 `pool_pre_ping=True` 与 `pool_recycle=3600`，避免 MySQL 空闲断连。
- Session 采用请求级生命周期，依赖结束时自动关闭。
- 本阶段没有业务表；Alembic 只创建了 `alembic_version`。

## 7. 未来模块边界（规划，不在本阶段实现）

| 模块 | 可能的内容 |
|---|---|
| `modules/auth` | 注册、登录、JWT / Session |
| `modules/training` | 术语抽取、准备计时、演讲流程 |
| `modules/speech` | 录音上传、格式校验、对象存储 |
| `modules/analysis` | 转写、语速/停顿/填充词分析、AI 评分 |
| `modules/learning` | 沟通技巧课程、情景模拟 |
| `modules/billing` | 会员套餐、订单、支付回调 |

拆分时保持「一个模块一个目录」，内部再分 router / service / repository；
只有模块之间确实需要复用时才上移到 `services/`。

## 8. 关键取舍

- **单体优先**：当前团队与流量不需要微服务，单进程 + 单库更易部署和调试。
- **空迁移**：本阶段只验证迁移链路，不提前设计业务表，避免错误 schema 固化。
- **前端代理**：开发时使用 Vite proxy，减少本地 CORS 配置；生产环境交给网关。
- **不引入 Redis/Celery**：暂无异步任务与缓存需求，避免过度设计。