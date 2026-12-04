# SpeakUp

SpeakUp 是一个 **AI 演讲与沟通能力训练平台**：随机抽取专业术语，给 15 分钟准备时间，完成 3 分钟演讲，并通过录音与 AI 分析获得反馈。

> 当前版本（v0.1）只包含 **前后端空框架、数据库连接、Alembic 迁移与健康检查**。
> 注册登录、录音、AI 分析、会员订阅等业务功能均未实现。

## 技术栈

| 层 | 技术 |
|---|---|
| 前端 | React 18 + TypeScript + Vite + Ant Design 5 + React Router 6 + Axios |
| 后端 | Python 3.11+ + FastAPI + SQLAlchemy 2.x + Pydantic 2 + Alembic |
| 数据库 | MySQL 8.0+（InnoDB / utf8mb4） |
| 工程 | Git + Docker Compose + `.env` 环境变量 |

整体为 **前后端分离的模块化单体**，不使用微服务。

## 目录结构

```
SpeakUp/
├── frontend/                 React 应用
│   ├── public/
│   └── src/
│       ├── assets/           静态资源
│       ├── components/       可复用组件（HealthStatusCard）
│       ├── layouts/          页面布局（MainLayout）
│       ├── pages/            页面（HomePage / NotFoundPage）
│       ├── routes/           路由表
│       ├── services/         Axios 实例与 API 封装
│       ├── hooks/            自定义 Hooks（useHealth）
│       ├── types/            TypeScript 类型
│       ├── utils/            工具函数（预留）
│       ├── App.tsx
│       └── main.tsx
├── backend/                  FastAPI 应用
│   ├── app/
│   │   ├── api/v1/           路由层
│   │   ├── core/             配置、统一响应、异常处理
│   │   ├── db/               引擎、Session、Base、连接测试
│   │   ├── models/           ORM 模型（预留）
│   │   ├── schemas/          Pydantic Schema（预留）
│   │   ├── services/         业务服务（预留）
│   │   ├── modules/          业务模块（预留）
│   │   ├── utils/            工具（预留）
│   │   └── main.py           应用入口
│   ├── alembic/              迁移脚本
│   ├── tests/                pytest 测试
│   ├── alembic.ini
│   ├── requirements.txt
│   └── requirements-dev.txt
├── docs/                     架构 / 数据库 / 开发文档
├── scripts/init_mysql.sql    手动初始化数据库的 SQL 模板
├── docker-compose.yml        MySQL 服务
├── .env.example
├── .gitignore
└── README.md
```

## 环境要求

- Node.js 20+（推荐 22/24）
- Python 3.11+（本机可用 `py -3.13`）
- MySQL 8.0+，或 Docker Desktop
- Git

## 快速开始

### 1. 配置环境变量

```bash
cp .env.example .env
```

编辑 `.env`，至少修改：

```ini
MYSQL_PASSWORD=你的应用用户密码
MYSQL_ROOT_PASSWORD=你的 root 密码
```

> `.env` 已被 `.gitignore` 忽略，不要提交到 Git。
> 前端如果使用默认 `/api/v1` + Vite 代理，无需额外环境变量。

### 2. 启动 MySQL

**方式 A：Docker Compose（推荐，需要 Docker）**

```bash
docker compose up -d mysql
docker compose ps
```

如果宿主机 3306 已被占用，在 `.env` 中设置 `MYSQL_PORT=3307`，同时把
`MYSQL_HOST=127.0.0.1`、`MYSQL_PORT=3307` 用于后端连接。

**方式 B：使用本机已有 MySQL**

用 root 账号执行 `scripts/init_mysql.sql`（先把 `__PASSWORD__` 替换为 `.env` 中的
`MYSQL_PASSWORD`），或手工执行：

```sql
CREATE DATABASE IF NOT EXISTS speakup
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS 'speakup'@'%' IDENTIFIED BY '你的密码';
GRANT ALL PRIVILEGES ON speakup.* TO 'speakup'@'%';
FLUSH PRIVILEGES;
```

### 3. 启动后端

```bash
cd backend
py -3.13 -m venv .venv
# Windows
.venv\Scripts\activate
# macOS / Linux
# source .venv/bin/activate

pip install -r requirements-dev.txt
alembic upgrade head
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

- API 文档：http://127.0.0.1:8000/docs
- 健康检查：http://127.0.0.1:8000/api/v1/health

### 4. 启动前端

```bash
cd frontend
npm install
npm run dev
```

打开 http://127.0.0.1:5173/ ，页面会显示后端连接状态。

### 5. 验证

```bash
curl http://127.0.0.1:8000/api/v1/health
```

预期：

```json
{
  "code": 200,
  "message": "SpeakUp backend is running",
  "data": { "status": "healthy" }
}
```

## 常用命令

| 位置 | 命令 | 说明 |
|---|---|---|
| `frontend/` | `npm run dev` | 启动开发服务器 |
| `frontend/` | `npm run build` | 类型检查 + 生产构建 |
| `frontend/` | `npm run preview` | 预览构建产物 |
| `backend/` | `uvicorn app.main:app --reload` | 启动后端 |
| `backend/` | `pytest` | 运行测试 |
| `backend/` | `alembic upgrade head` | 应用迁移 |
| `backend/` | `python -m app.db.test_connection` | 测试数据库连接 |
| 根目录 | `docker compose up -d mysql` | 启动 MySQL |

## 测试说明

```bash
cd backend
pytest                         # 健康检查 + 数据库连接
pytest -m "not integration"    # 跳过需要 MySQL 的测试
```

数据库测试需要可用的 `.env` 或 `DATABASE_URL`。

## 本阶段范围

已包含：

- 前端欢迎页、路由、Axios 封装、健康状态展示
- FastAPI 分层入口、CORS、统一响应、异常处理
- MySQL 连接、Alembic 空迁移、连接测试
- Docker Compose（MySQL）与完整文档

**不包含**：用户系统、录音、AI 分析、会员订阅等具体业务。

## 文档

- [系统架构](docs/ARCHITECTURE.md)
- [数据库与迁移](docs/DATABASE.md)
- [开发规范](docs/DEVELOPMENT.md)
- [文件地图](docs/FILE_MAP.md)
- [学习笔记（边做边学）](learning-notes/README.md)
- [Git 使用教程](learning-notes/10-git-tutorial.md)