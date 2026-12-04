# 开发规范

## 1. 环境准备

```bash
# 前端
cd frontend
npm install

# 后端
cd backend
py -3.13 -m venv .venv
.venv\Scripts\activate        # Windows
# source .venv/bin/activate   # macOS / Linux
pip install -r requirements-dev.txt
```

根目录执行：

```bash
cp .env.example .env
```

填写 MySQL 密码；`.env` 不提交。

## 2. 日常启动

```bash
# 1) 数据库（Docker 或本机 MySQL 二选一）
docker compose up -d mysql

# 2) 后端
cd backend
alembic upgrade head
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000

# 3) 前端
cd frontend
npm run dev
```

- 前端：http://127.0.0.1:5173
- 后端文档：http://127.0.0.1:8000/docs
- 健康检查：http://127.0.0.1:8000/api/v1/health

## 3. 环境变量规范

| 规则 | 说明 |
|---|---|
| 只提交 `.env.example` | 真实 `.env` 已被 `.gitignore` 忽略 |
| 不在代码里写死密码 | 用 `settings.*` 读取 |
| 前端不读数据库配置 | 前端只拿 API 地址 `VITE_API_BASE_URL` |
| 生产使用平台 Secret | Docker Secret / K8s Secret / 云厂商参数服务 |
| 新增变量同步示例 | 改代码时同时更新 `.env.example` 和 README |

## 4. 后端规范

### 4.1 分层职责

- **endpoint**：解析入参、调用 service、返回统一响应；不写复杂业务。
- **service**：业务规则、事务边界、跨模型编排。
- **model**：仅描述表结构与关系，不写业务。
- **schema**：请求/响应校验，不直接暴露 ORM 对象。
- **core**：配置、响应、异常等横切能力。
- **db**：Engine、Session、Base，不放业务逻辑。

### 4.2 命名

| 对象 | 规则 | 示例 |
|---|---|---|
| 文件/模块 | snake_case | `health.py` |
| 函数/变量 | snake_case | `get_current_user` |
| 类 | PascalCase | `HealthData` |
| 常量 | UPPER_SNAKE_CASE | `DEFAULT_PAGE_SIZE` |
| API 路径 | 小写复数名词 | `/api/v1/speeches` |

### 4.3 返回与异常

- 所有接口返回 `ApiResponse` 信封。
- 业务错误抛 `AppException`，不要手工拼 `HTTPException` 响应体。
- 校验错误自动转 422 信封。
- 路由函数保持短小；复杂逻辑放 `services/`。

```python
from app.core.exceptions import AppException


def get_speech_or_404(speech_id: int):
    speech = ...
    if speech is None:
        raise AppException("Speech not found", code=404, status_code=404)
    return speech
```

### 4.4 新增一个 API 的步骤

1. 在 `app/schemas/` 定义请求/响应模型；
2. 在 `app/services/` 写业务函数；
3. 在 `app/api/v1/endpoints/` 新建路由并挂到 `router.py`；
4. 为接口补 pytest 用例；
5. 更新 `/docs` 能看到接口说明（FastAPI 自动生成）。

## 5. 前端规范

### 5.1 目录职责

- `pages/`：路由页面，允许组合 hooks 与组件。
- `components/`：无路由依赖的展示/交互组件。
- `services/`：唯一允许直接使用 Axios 的地方。
- `hooks/`：可复用的数据与状态逻辑。
- `types/`：跨文件共享类型。
- `utils/`：纯函数，无 React 依赖。

### 5.2 约定

- 组件文件 PascalCase，Hook 以 `use` 开头。
- 不在组件里硬编码接口 URL；使用 `services/`。
- 不把后端数据库字段直接散落成魔法字符串，统一放 `types/`。
- Ant Design 组件优先，避免自造重复基础控件。
- 新增页面时同步更新 `routes/index.tsx`。

### 5.3 构建检查

```bash
cd frontend
npm run build     # tsc --noEmit + vite build
```

提交前必须通过。

## 6. Git 规范

### 6.1 分支

| 分支 | 用途 |
|---|---|
| `main` | 可运行稳定版本，禁止直接提交 |
| `feat/<name>` | 新功能 |
| `fix/<name>` | 缺陷修复 |
| `docs/<name>` | 文档 |
| `chore/<name>` | 工程配置 |

### 6.2 提交信息

使用 Conventional Commits：

```
feat: add speech recording endpoint
fix: handle expired mysql connection
docs: update database migration guide
test: cover health error envelope
chore: add docker compose for mysql
```

要求：

- 一次提交只做一件事；
- 提交前跑通 `pytest` 和 `npm run build`；
- 不提交 `.env`、`node_modules`、`dist`、`.venv`；
- 迁移文件必须和模型改动一起提交。

### 6.3 推荐流程

```bash
git checkout -b feat/auth
# 开发 + 测试
git add <files>
git commit -m "feat: ..."
git push -u origin feat/auth
# 发起 PR，至少一人 review
```

## 7. 测试规范

| 类型 | 命令 | 说明 |
|---|---|---|
| 后端单元/接口 | `cd backend && pytest` | 默认包含 DB 集成测试 |
| 跳过 DB | `pytest -m "not integration"` | 无 MySQL 环境时 |
| 数据库连接 | `python -m app.db.test_connection` | 独立脚本 |
| 前端类型/构建 | `cd frontend && npm run build` | 类型错误会阻断构建 |

新增接口至少覆盖：

- 正常返回结构与状态码；
- 参数校验失败；
- 业务异常/404。

## 8. 学习笔记约定

每完成一个任务，必须同步更新 `learning-notes/`：

1. 在 `learning-notes/00-task-log.md` 末尾追加任务记录；
2. 把新知识点写进对应分类文件（Python / FastAPI / 数据库 / Alembic / React / Vite / Docker / 架构测试）；
3. 新领域创建 `NN-topic.md` 并更新索引；
4. 只记录实际验证过的结果，未执行的要注明原因；
5. 不记录密码、Token 等敏感信息。

具体格式见 [`learning-notes/_template.md`](../learning-notes/_template.md)。

## 9. 本阶段边界

当前只允许：

- 修补工程骨架、健康检查、文档；
- 调整配置、目录、Docker 与迁移链路。

暂不允许提前实现：注册登录、录音上传、AI 分析、会员支付等业务。
下一阶段开始前先补充数据模型评审与 API 契约。