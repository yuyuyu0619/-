# 数据库知识点（MySQL + SQLAlchemy）

对应代码：`backend/app/db/`、`backend/app/core/config.py`。
验证环境：MySQL 8.0.40（隔离实例 3307）。

---

## 1. MySQL 基础选择：InnoDB + utf8mb4

**是什么**：

- InnoDB 是 MySQL 8 默认存储引擎，支持事务、行级锁、外键、崩溃恢复。
- utf8mb4 是真正的 4 字节 UTF-8，能存 emoji、生僻字。

**本项目**：

```sql
CREATE DATABASE speakup
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

Docker 启动参数也强制：

```yaml
command:
  - --character-set-server=utf8mb4
  - --collation-server=utf8mb4_unicode_ci
```

**为什么**：

- 用户昵称、演讲文本、AI 反馈都可能包含 emoji；
- 排序规则统一，避免不同表比较时行为不一致；
- InnoDB 是后续用户/订单/录音元数据的基础。

**坑**：

- 只改数据库字符集不够，连接串也要 `charset=utf8mb4`；
- 老表可能是 `utf8`（3 字节），需要单独迁移；
- 不要用 `utf8mb4_general_ci` 和 `unicode_ci` 混用，除非明确知道差异。

---

## 2. DSN：连接字符串的组成

**是什么**：SQLAlchemy 的 MySQL DSN：

```text
mysql+pymysql://user:password@host:port/database?charset=utf8mb4
```

**本项目**：`app/core/config.py` 用 `MYSQL_*` 拼接，或直接读取 `DATABASE_URL`。

**为什么**：

- 账号密码放环境变量；
- 换主机/端口不需要改代码；
- `pymysql` 是纯 Python 驱动，安装简单。

**关键细节：URL 编码**

用户名/密码可能包含 `@`、`:`、`/`、`#` 等字符。如果不编码，
DSN 会被解析错。本项目用：

```python
from urllib.parse import quote

user = quote(self.mysql_user, safe="")
password = quote(self.mysql_password, safe="")
database = quote(self.mysql_database, safe="")
```

**坑**：

- 不要用 `quote_plus` 处理 DSN 的 userinfo：它会把空格编码成 `+`，
  而 userinfo 里的 `+` 通常被当作字面加号，可能导致密码错误。
- 如果 `DATABASE_URL` 已包含编码后的密码，就不要再二次编码。

---

## 3. Engine：创建不等于连接

**是什么**：`create_engine()` 只是创建连接池和方言对象，**不会立即连接数据库**。

**本项目**：

```python
engine = create_engine(
    settings.sqlalchemy_database_uri,
    pool_pre_ping=True,
    pool_recycle=3600,
    echo=False,
)
```

**为什么**：

- 应用启动不依赖数据库可用，健康检查可以独立返回；
- 连接在第一次执行 SQL 时才建立；
- 测试健康检查不需要 MySQL，正是这个原因。

**参数解释**：

| 参数 | 作用 |
|---|---|
| `pool_pre_ping` | 取连接前先 ping，自动丢弃失效连接 |
| `pool_recycle=3600` | 连接超过 1 小时主动回收，避免 MySQL 断空闲连接 |
| `echo=False` | 不打印 SQL；调试时可临时设 True |

**坑**：

- `create_engine` 不报错不代表数据库能连；
- 连接池是进程级的，多 worker 会各有一份；
- 生产要按并发调整 `pool_size` / `max_overflow`，当前用默认值。

---

## 4. Session 与 DeclarativeBase

**是什么**：

- `Session` 是工作单元，负责查询、事务、对象身份映射。
- `DeclarativeBase` 是 SQLAlchemy 2.x 的模型基类。

**本项目**：

```python
class Base(DeclarativeBase):
    pass

SessionLocal = sessionmaker(
    bind=engine,
    autoflush=False,
    autocommit=False,
    expire_on_commit=False,
)
```

**为什么**：

- 每个请求一个 Session，避免跨请求共享状态；
- `expire_on_commit=False` 让提交后仍能读取对象属性，减少额外查询；
- `autoflush=False` 让 flush 时机更可控。

**坑**：

- 不要把 `SessionLocal()` 放在模块级全局；
- 一个 Session 不是线程安全的；
- 提交/回滚后要理解对象状态，避免“过期属性”触发隐式查询。

---

## 5. 请求级依赖 `get_db`

```python
def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
```

**为什么**：

- FastAPI 在请求结束时执行 `finally`；
- 即使路由抛异常也会关闭连接；
- 未来可以在这里统一做 `commit/rollback`（也可以放 service 层，需团队约定）。

**坑**：

- 不要在 `finally` 里无条件 `commit`，异常时应该回滚；
- 关闭 Session 不等于关闭 Engine。

---

## 6. 连接测试：为什么用 `SELECT 1`

**本项目**：

```python
with engine.connect() as connection:
    value = connection.execute(text("SELECT 1")).scalar_one()
```

**为什么**：

- 不依赖任何业务表；
- 能验证网络、账号、权限、数据库选择；
- `scalar_one()` 明确期望“恰好一个标量”。

**坑**：

- 只有建表/查询业务表才能验证字符集和写入权限；
- 连接测试通过不代表迁移已执行。

**运行**：

```bash
python -m app.db.test_connection
# Database connection OK
```

---

## 7. MySQL 用户与权限

**本项目**（脚本模板在 `scripts/init_mysql.sql`）：

```sql
CREATE USER IF NOT EXISTS 'speakup'@'%' IDENTIFIED BY '<password>';
GRANT ALL PRIVILEGES ON speakup.* TO 'speakup'@'%';
FLUSH PRIVILEGES;
```

**为什么**：

- 应用只拿到 `speakup` 库权限，不用 root；
- `'%'` 允许从容器/本机连接；
- 生产应收窄到具体网段。

**坑**：

- `'speakup'@'localhost'` 和 `'speakup'@'%'` 是不同账号；
- 改密码后要同步 `.env`；
- 不要把 root 账号给应用。

---

## 8. caching_sha2_password 与 SSL

MySQL 8 默认认证插件是 `caching_sha2_password`。
在某些客户端 + 非 SSL 连接下，会报：

```text
Authentication requires secure connection
```

**本项目实际遇到**：

- 用 MySQL CLI 以非 SSL 登录新用户时被拒绝；
- 后端 PyMySQL + `cryptography` 可以完成 RSA 公钥交换，连接成功。

**可选处理**：

1. 使用 SSL（推荐生产）；
2. 确保 PyMySQL + cryptography 正常（本项目的方式）；
3. 仅在本地临时用 `mysql_native_password`（不推荐长期）。

**坑**：

- 不要为了省事在生产关闭 SSL；
- `--ssl-mode=DISABLED` 只适合本地排查；
- 客户端版本和服务端认证插件要匹配。

---

## 9. 端口与实例隔离

**本机情况**：

- 3306 已有 MySQL88 服务，需要未知密码；
- 验证时用 `--initialize-insecure` 在 3307 启了隔离实例；
- 验证结束已停止并删除临时数据目录；
- 没有修改 3306 的任何数据。

**为什么这样做**：

- 不猜/不覆盖用户已有数据库；
- 端口隔离，互不影响；
- 验证结果真实，同时清理环境。

**坑**：

- `--initialize-insecure` 会创建空密码 root，**只能用于本地临时实例**；
- 同一台机器跑多实例必须改 `port`、`datadir`、`pid-file`；
- Docker 映射端口冲突时改宿主端口（`3307:3306`），容器内仍是 3306。

---

## 10. 当前数据库状态

- 数据库：`speakup`
- 表：只有 `alembic_version`
- 版本：`0001_initial`
- 没有用户、录音、演讲等业务表（本阶段刻意不做）

**为什么**：先验证“连接 + 迁移”链路，避免在需求未定时固化错误 schema。

---

## 本篇自测汇总

1. 为什么 `create_engine` 不连接数据库，健康检查还能通过？
2. `pool_pre_ping` 解决了什么问题？
3. 用户密码含 `@` 时，DSN 应该怎么处理？为什么不用 `quote_plus`？
4. 为什么每个请求一个 Session，而不是全局一个？
5. `caching_sha2_password` 在什么情况下会要求安全连接？
6. 为什么验证时用 3307，而不是直接用 3306？