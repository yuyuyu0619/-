# Python 知识点

对应环境：Python 3.11+（本项目实际使用 3.13.12），代码在 `backend/`。

---

## 1. 为什么用虚拟环境（venv）

**是什么**：venv 为项目创建独立的 Python 解释器和 `site-packages`，
项目依赖不会污染全局 Python。

**本项目**：

```bash
cd backend
py -3.13 -m venv .venv
.venv\Scripts\activate
pip install -r requirements-dev.txt
```

**为什么**：

- 不同项目可能依赖同一个包的不同版本；
- 全局安装容易和系统工具冲突；
- `.venv/` 被 `.gitignore` 忽略，环境可随时重建。

**坑**：

- 本机 `python` 默认是 3.10，而项目要求 3.11+，所以用 `py -3.13` 明确版本。
- `py -0p` 可以列出本机所有 Python 版本。
- Git Bash 里的激活命令是 `source .venv/Scripts/activate`，PowerShell/CMD 是
  `.venv\Scripts\activate`。
- 不要在项目根目录和 `backend/` 各建一个 venv，容易装错地方。

**自测**：

1. 为什么 `.venv` 不能提交到 Git？
2. `py -3.13 -m venv .venv` 中的 `-m` 是什么意思？

---

## 2. 包与导入：`__init__.py` 和 `app.` 前缀

**是什么**：`app/` 是一个 Python 包，子目录（`api`、`core`、`db`…）也是包。
`__init__.py` 让包结构显式化，也方便写包级导出。

**本项目**：

```text
backend/app/
├── __init__.py
├── main.py
├── api/__init__.py
├── core/__init__.py
└── db/__init__.py
```

所有内部导入都写绝对路径：

```python
from app.core.config import settings
from app.db.session import engine
```

**为什么**：

- 运行入口是 `backend/` 目录（`uvicorn app.main:app`、`pytest`、`alembic`），
  所以 `app` 是顶层包；
- 绝对导入比 `from ..core import ...` 更清楚，移动文件时不容易断。

**坑**：

- 在 `backend/app/` 里直接 `python main.py` 可能找不到 `app` 包；
  应回到 `backend/` 用 `python -m ...` 或 `uvicorn app.main:app`。
- Alembic 从 `backend/` 启动时，`alembic/env.py` 里需要把 `backend/` 加进
  `sys.path`，否则 `import app.*` 会失败。本项目已经这样处理。

**自测**：

1. 为什么本项目用 `from app.x import y`，而不是相对导入？
2. `uvicorn app.main:app` 里的 `app.main:app` 分别指什么？

---

## 3. 类型标注：`str | None`、Generic、TypeVar

**是什么**：Python 的类型标注不影响运行，但能让 IDE、类型检查器和协作者
更早发现错误。

**本项目**：

```python
class Settings(BaseSettings):
    database_url: str | None = None

T = TypeVar("T")

class ApiResponse(BaseModel, Generic[T]):
    code: int = 200
    message: str = "success"
    data: T | None = None
```

**为什么**：

- `str | None` 明确表示“可能没有值”，避免到处写 `Optional[str]`；
- 泛型让同一个响应信封可以承载 `HealthData`、未来的 `UserData` 等；
- Pydantic 会根据泛型生成正确的 JSON Schema 和序列化逻辑。

**坑**：

- `str | None` 需要 Python 3.10+；本项目最低 3.11，没问题。
- 只写类型不会自动校验；真正校验发生在 Pydantic / FastAPI 层。
- `data: T | None` 在 `ApiResponse[HealthData]` 中会变成
  `HealthData | None`，所以成功响应也可能出现 `data: null`，前端要判空。

**自测**：

1. `TypeVar` 和 `Generic` 一起解决了什么问题？
2. 为什么 `HealthData` 不直接写成 `dict`？

---

## 4. 生成器依赖：`yield` 与 `get_db`

**是什么**：带 `yield` 的函数返回生成器；FastAPI 的依赖会在请求开始时执行到
`yield`，请求结束后继续执行 `finally`。

**本项目**：

```python
def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
```

**为什么**：

- 每个请求拿到独立 Session；
- 无论请求成功还是抛异常，`finally` 都会关闭连接；
- 避免把 Session 做成全局单例导致线程安全问题。

**坑**：

- 不要在依赖外长期持有 Session；
- `yield` 之后的代码是“清理阶段”，不要在里面做业务；
- 类型标注用 `collections.abc.Generator`，不要用已弃用的 `typing.Generator`。

**自测**：

1. 如果路由抛异常，`finally` 还会执行吗？
2. 为什么不能每个请求共用一个全局 Session？

---

## 5. 配置缓存：`lru_cache`

**是什么**：`@lru_cache` 缓存函数结果。`get_settings()` 只在第一次调用时读取
环境变量和 `.env`，之后复用同一个对象。

**本项目**：`backend/app/core/config.py`

```python
@lru_cache
def get_settings() -> Settings:
    return Settings()

settings = get_settings()
```

**为什么**：

- 配置是进程级只读数据，不需要每次请求重新解析；
- 多个模块导入 `settings` 时保持一致；
- 测试里如果需要改配置，可以 `get_settings.cache_clear()` 后重建。

**坑**：

- 运行中修改环境变量不会自动生效；
- `lru_cache` 缓存的是对象引用，不要在里面放可变全局状态（比如 Session）。

**自测**：

1. 为什么要用 `lru_cache` 而不是每次 `Settings()`？
2. 测试中如何强制重新读取配置？

---

## 6. 环境变量与 `.env` 的优先级

**是什么**：`pydantic-settings` 会按优先级合并配置：进程环境变量 >
`.env` 文件 > 字段默认值。

**本项目**：

```python
model_config = SettingsConfigDict(
    env_file=(".env", "../.env"),
    extra="ignore",
)
```

**为什么**：

- 本地开发把密码放根目录 `.env`；
- CI/生产用平台注入环境变量，覆盖文件；
- 代码里不出现密码，`.env` 被 Git 忽略。

**坑**：

- `uvicorn` 从 `backend/` 启动时，`../.env` 才指向项目根目录；
- `.env` 写错变量名不会报错（`extra="ignore"`），只会静默使用默认值；
- 不要把生产密钥写进 `.env.example`。

**自测**：

1. 进程环境变量和 `.env` 同时存在时谁优先？
2. 为什么 `.env` 一定要进 `.gitignore`？

---

## 7. `if __name__ == "__main__"`

**是什么**：只有直接运行文件时才执行该分支；被 import 时不执行。

**本项目**：`backend/app/db/test_connection.py`

```python
if __name__ == "__main__":
    check_database_connection()
    print("Database connection OK")
```

**为什么**：

- 同一文件既能作为模块被测试导入，也能作为脚本执行；
- 避免 import 时产生副作用。

**坑**：

- 在包内用 `python backend/app/db/test_connection.py` 可能破坏导入路径；
  应使用 `python -m app.db.test_connection`。

**自测**：

1. `python -m app.db.test_connection` 和直接运行文件有什么区别？
2. 为什么测试导入模块时不应该连接数据库？

---

## 8. 异常与日志

**是什么**：业务异常用自定义 `AppException`；未捕获异常交给统一处理器并记录日志。

**本项目**：

```python
class AppException(Exception):
    def __init__(self, message: str, code: int = 400, status_code: int = 400):
        ...
```

```python
logger.exception("Unhandled exception", exc_info=exc)
```

**为什么**：

- 业务代码只关心“抛什么”，不关心 HTTP 细节；
- 统一处理器把异常转成统一 JSON；
- `logger.exception` 会带堆栈，方便排查 500。

**坑**：

- 不要把数据库密码、Token 写进异常信息或日志；
- 不要把 500 的堆栈直接返回给前端。

**自测**：

1. 为什么路由里不直接 `return JSONResponse(...)` 处理业务错误？
2. `logger.exception` 和 `logger.error` 的区别是什么？

---

## 9. Windows 环境注意点

- 路径可用 `/`，Git Bash 下 `D:/...` 与 `/d/...` 都常见；
- Python 可执行文件在 `.venv/Scripts/`，不是 `bin/`；
- MySQL 服务可能已占用 3306，需要显式用 3307 做隔离验证；
- 控制台编码可能不是 UTF-8，读取中文文件/日志时注意显式指定编码。

---

## 本篇自测汇总

1. 为什么本项目固定用 Python 3.11+，而不是系统默认的 3.10？
2. 画出一个请求从 `get_db` 到 `finally` 的完整生命周期。
3. 如果密码里包含 `@`、`:`、`/`，直接拼 DSN 会怎样？应该怎么处理？
4. 为什么 Alembic 需要把 `backend/` 加入 `sys.path`？
5. `lru_cache` 和 `.env` 的组合，在测试中可能带来什么问题？