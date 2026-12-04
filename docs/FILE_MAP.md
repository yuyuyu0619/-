# SpeakUp 文件地图

> 这份文件解释仓库里每个文件/目录的职责，以及“想改某件事时该去哪”。
> 新增文件后，请同步更新本页和 `learning-notes/00-task-log.md`。

---

## 1. 项目整体结构

```text
SpeakUp/
├── frontend/          React + TypeScript + Vite 前端
├── backend/           FastAPI + SQLAlchemy 后端
├── docs/              架构、数据库、开发规范、文件地图
├── learning-notes/    边做边学的分类笔记
├── scripts/           运维/初始化脚本
├── docker-compose.yml MySQL 容器
├── .env.example       环境变量模板
├── .gitignore         Git 忽略规则
├── AGENTS.md          协作与学习约定
└── README.md          项目入口文档
```

技术栈：React 18 + TypeScript + Vite + Ant Design / FastAPI + SQLAlchemy 2.x +
MySQL 8 + Alembic。前后端分离的模块化单体。

---

## 2. 根目录文件

| 文件 | 作用 | 什么时候改 |
|---|---|---|
| `README.md` | 项目介绍、技术栈、启动步骤、验证方式 | 技术栈、启动方式变化时 |
| `AGENTS.md` | 给协作者/Agent 的固定约定，含学习笔记规则 | 开发流程或阶段边界变化时 |
| `.env.example` | 后端环境变量模板：应用、CORS、MySQL | 新增后端配置项时 |
| `.gitignore` | 忽略 `.env`、依赖、构建产物、缓存 | 新增生成目录/敏感文件时 |
| `.gitattributes` | 统一换行符：代码 LF、批处理 CRLF | 文件类型/换行策略变化时 |
| `docker-compose.yml` | MySQL 8.0 服务、数据卷、健康检查 | 数据库版本/端口/参数变化时 |
| `scripts/init_mysql.sql` | 手动创建 `speakup` 库与用户的 SQL 模板 | 数据库账号策略变化时 |
| `docs/ARCHITECTURE.md` | 系统架构、分层、请求流、模块规划 | 架构调整时 |
| `docs/DATABASE.md` | MySQL 配置、连接方式、Alembic 命令 | 数据库/迁移流程变化时 |
| `docs/DEVELOPMENT.md` | 日常开发、Git、测试、学习笔记规范 | 团队规范变化时 |
| `docs/FILE_MAP.md` | 本文件：逐文件职责说明 | 新增/移动文件时 |

---

## 3. 前端 `frontend/`

### 3.1 构建与配置

| 文件 | 作用 | 什么时候改 |
|---|---|---|
| `index.html` | 浏览器入口，挂载 `#root`，加载 `main.tsx` | 标题、SEO、根节点变化时 |
| `package.json` | 依赖、脚本（dev/build/preview） | 加依赖、改脚本时 |
| `package-lock.json` | 锁定依赖版本，保证安装可复现 | 由 npm 自动更新，不手改 |
| `vite.config.ts` | React 插件、5173 端口、`/api` 开发代理 | 端口/代理/构建配置变化时 |
| `tsconfig.json` | TypeScript 严格模式、模块解析、JSX 配置 | 编译规则变化时 |
| `frontend/.env.example` | 前端环境变量模板：`VITE_API_BASE_URL` | 新增前端公开变量时 |
| `public/favicon.svg` | 站点图标 | 品牌变化时 |

### 3.2 `src/` 源码

| 文件 | 作用 | 什么时候改 |
|---|---|---|
| `src/main.tsx` | React 根渲染；AntD `ConfigProvider`、中文 locale、主题 token | 全局主题/语言变化时 |
| `src/App.tsx` | 只挂载 `RouterProvider` | 几乎不用改 |
| `src/routes/index.tsx` | 路由表：`/` 首页、`*` 404 | 新增页面时 |
| `src/layouts/MainLayout.tsx` | 全站布局：Header、Content、Footer、`Outlet` | 导航/页脚/整体布局变化时 |
| `src/pages/HomePage.tsx` | 欢迎页：标题、健康状态卡、规划列表 | 首页内容变化时 |
| `src/pages/NotFoundPage.tsx` | 404 页面 | 404 交互变化时 |
| `src/components/HealthStatusCard.tsx` | 健康状态 UI：加载/成功/失败三态 | 后端状态展示变化时 |
| `src/hooks/useHealth.ts` | 调健康接口、管理三态、竞态保护、刷新 | 健康检查逻辑变化时 |
| `src/services/http.ts` | Axios 实例：baseURL、超时、公共头 | 接口基地址/拦截器变化时 |
| `src/services/health.ts` | 健康检查 API 函数 | 健康接口路径/返回类型变化时 |
| `src/types/api.ts` | `ApiResponse<T>`、`HealthData` 类型 | 前后端契约变化时 |
| `src/index.css` | 全局背景、字体、链接、选中色 | 全局样式变化时 |
| `src/vite-env.d.ts` | Vite 环境变量类型声明 | 几乎不用改 |
| `src/assets/.gitkeep` | 保留空目录；未来放图片/字体 | 放入资源后可删 |
| `src/utils/.gitkeep` | 保留空目录；未来放纯工具函数 | 放入工具后可删 |

---

## 4. 后端 `backend/`

### 4.1 依赖与工具配置

| 文件 | 作用 | 什么时候改 |
|---|---|---|
| `requirements.txt` | 运行时依赖：FastAPI、SQLAlchemy、PyMySQL、Alembic 等 | 加运行依赖时 |
| `requirements-dev.txt` | 开发/测试依赖：pytest、httpx | 加测试工具时 |
| `pytest.ini` | 测试目录、`-q`、`integration` 标记 | 测试配置变化时 |
| `alembic.ini` | Alembic 主配置：脚本位置、日志、URL 占位 | 迁移配置变化时 |

### 4.2 应用入口与路由

| 文件 | 作用 | 什么时候改 |
|---|---|---|
| `app/main.py` | 创建 FastAPI、CORS、异常处理、挂载 v1 路由、根路径 | 全局中间件/路由挂载变化时 |
| `app/api/v1/router.py` | v1 路由汇总，注册各 endpoint | 新增模块路由时 |
| `app/api/v1/endpoints/health.py` | `GET /api/v1/health` 健康检查 | 健康接口变化时 |
| `app/__init__.py` | 标记 `app` 包 | 几乎不用改 |
| `app/api/__init__.py`、`app/api/v1/__init__.py`、`endpoints/__init__.py` | 标记各级包 | 几乎不用改 |

### 4.3 核心能力 `app/core/`

| 文件 | 作用 | 什么时候改 |
|---|---|---|
| `core/config.py` | `Settings`：读环境变量、拼 MySQL DSN、CORS 列表 | 新增配置项/连接方式变化时 |
| `core/response.py` | 统一信封 `ApiResponse<T>` 与 `success()` | 响应契约变化时 |
| `core/exceptions.py` | 业务异常 `AppException`（code + status_code） | 新增异常类型时 |
| `core/exception_handlers.py` | 四类异常 → 统一 JSON；未知异常写日志 | 错误契约/日志策略变化时 |
| `core/__init__.py` | 标记包 | 几乎不用改 |

### 4.4 数据库 `app/db/`

| 文件 | 作用 | 什么时候改 |
|---|---|---|
| `db/base.py` | `Base(DeclarativeBase)`：所有 ORM 模型的基类 | 切换 ORM 基类时（很少） |
| `db/session.py` | Engine、`SessionLocal`、`get_db()` 依赖 | 连接池/会话配置变化时 |
| `db/test_connection.py` | 独立脚本：`SELECT 1` 验证连接 | 连接验证方式变化时 |
| `db/__init__.py` | 标记包 | 几乎不用改 |

### 4.5 业务分层占位

| 文件 | 作用 | 什么时候改 |
|---|---|---|
| `app/models/__init__.py` | 导出 `Base`；未来导入 ORM 模型供 Alembic 发现 | 新增模型时 |
| `app/schemas/__init__.py` | 未来放 Pydantic 请求/响应模型 | 新增接口时 |
| `app/services/__init__.py` | 未来放业务编排、事务 | 新增业务时 |
| `app/modules/__init__.py` | 未来按业务域拆模块 | 模块化重构时 |
| `app/utils/__init__.py` | 未来放通用工具 | 新增工具时 |

> 这些目录本阶段故意为空，只保留分层边界，不提前写业务。

### 4.6 Alembic 迁移

| 文件 | 作用 | 什么时候改 |
|---|---|---|
| `alembic/env.py` | 注入数据库 URL、`target_metadata`；online/offline 执行 | 迁移环境/多库配置变化时 |
| `alembic/script.py.mako` | 新迁移文件模板 | 自定义迁移模板时 |
| `alembic/README` | Alembic 生成的说明文件 | 一般不用改 |
| `alembic/versions/0001_initial_initial_schema.py` | 第一个空迁移；只建立版本记录 | 不要改历史迁移；新变更建新版本 |

### 4.7 测试

| 文件 | 作用 | 什么时候改 |
|---|---|---|
| `tests/test_health.py` | 健康接口精确 JSON；404 统一信封 | 健康接口/错误契约变化时 |
| `tests/test_db.py` | 真实 MySQL 的 `SELECT 1` 集成测试 | 连接测试逻辑变化时 |
| `tests/__init__.py` | 标记测试包 | 几乎不用改 |

---

## 5. 学习与文档

| 文件 | 作用 |
|---|---|
| `learning-notes/README.md` | 学习笔记索引、记录规则、阅读顺序 |
| `learning-notes/00-task-log.md` | 每个任务的目标、命令、验证、知识点、遗留问题 |
| `learning-notes/01-python.md` | Python 环境、包、类型、生成器、配置缓存 |
| `learning-notes/02-fastapi.md` | 路由、响应信封、CORS、异常、TestClient |
| `learning-notes/03-database-mysql-sqlalchemy.md` | MySQL、DSN、Engine、Session、连接测试 |
| `learning-notes/04-alembic.md` | 迁移原理、env.py、命令、版本表 |
| `learning-notes/05-react-typescript.md` | Hooks、三态、竞态、TypeScript |
| `learning-notes/06-vite-antd-axios.md` | 代理、环境变量、AntD、Axios 错误 |
| `learning-notes/07-docker-git.md` | Compose、端口、volume、Git 规范 |
| `learning-notes/08-architecture-testing.md` | 模块化单体、分层、测试与验收 |
| `learning-notes/09-linux-vmware.md` | VMware、VMX、NAT、RHEL 9 安装要点 |
| `learning-notes/10-git-tutorial.md` | Git 日常使用、分支、回退、远程排障 |
| `learning-notes/_template.md` | 知识点与任务记录模板 |
| `docs/FILE_MAP.md` | 本文件 |

---

## 6. 被忽略 / 自动生成的内容

| 路径 | 说明 |
|---|---|
| `.git/` | Git 仓库元数据，由 Git 管理 |
| `frontend/node_modules/` | npm 依赖，`npm install` 重建 |
| `frontend/dist/` | 前端构建产物，`npm run build` 重建 |
| `backend/.venv/` | Python 虚拟环境，按 requirements 重建 |
| `__pycache__/`、`*.pyc` | Python 字节码缓存 |
| `backend/.pytest_cache/` | pytest 缓存 |
| `.env`、`.env.local` | 本地敏感配置，不提交 |
| `.runtime/` | 本地验证日志/临时数据（如使用），不提交 |

---

## 7. 按任务找文件

| 我想…… | 先看/改这里 |
|---|---|
| 改首页文案、布局 | `frontend/src/pages/HomePage.tsx` |
| 加一个新页面 | `pages/` + `routes/index.tsx` |
| 改导航/页脚 | `layouts/MainLayout.tsx` |
| 加一个前端 API | `services/` + `types/` + `hooks/` |
| 改后端地址/代理 | `frontend/vite.config.ts`、`.env` |
| 加一个后端接口 | `api/v1/endpoints/` + `api/v1/router.py` |
| 改统一响应/错误 | `core/response.py`、`core/exception_handlers.py` |
| 加配置项 | `core/config.py` + `.env.example` |
| 改数据库连接 | `core/config.py` + `db/session.py` |
| 加数据表 | `models/` + Alembic 新迁移 |
| 改健康检查 | `endpoints/health.py` + `tests/test_health.py` |
| 启动/联调失败 | `docs/DEVELOPMENT.md`、`learning-notes/` 对应分类 |
| 了解架构决策 | `docs/ARCHITECTURE.md` |

---

## 8. 一次请求的路径（速查）

```text
HomePage
 → HealthStatusCard
 → useHealth
 → services/health.ts
 → services/http.ts
 → GET /api/v1/health
 → Vite proxy（dev）
 → backend/app/main.py
 → api/v1/router.py
 → endpoints/health.py
 → core/response.py
 → JSON 返回
 → useHealth 更新状态
 → HealthStatusCard 渲染成功/失败
```

数据库不在这条路径上；只有使用 `get_db` 的接口、连接测试、
Alembic 迁移才会真正访问 MySQL。

---

## 9. 新增文件时放哪里

| 新内容 | 位置 |
|---|---|
| 页面 | `frontend/src/pages/` |
| 可复用组件 | `frontend/src/components/` |
| 数据请求 | `frontend/src/services/` |
| 请求状态逻辑 | `frontend/src/hooks/` |
| 共享类型 | `frontend/src/types/` |
| 后端新接口 | `backend/app/api/v1/endpoints/` |
| 请求/响应 Schema | `backend/app/schemas/` |
| 业务逻辑 | `backend/app/services/` |
| ORM 模型 | `backend/app/models/` |
| 通用工具 | 后端 `app/utils/`，前端 `src/utils/` |
| 数据库变更 | `backend/alembic/versions/` |
| 新知识笔记 | `learning-notes/NN-topic.md` |

新增后记得：

1. 更新本文件；
2. 更新 `README.md` / `docs/` 中受影响的说明；
3. 在 `learning-notes/00-task-log.md` 追加任务记录。