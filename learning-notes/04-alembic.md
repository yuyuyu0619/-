# Alembic 知识点

对应文件：`backend/alembic.ini`、`backend/alembic/env.py`、
`backend/alembic/versions/0001_initial_initial_schema.py`。

---

## 1. 为什么需要迁移，而不是 `Base.metadata.create_all()`

**是什么**：

- `create_all()` 只能“建缺失的表”，不会改列、加索引、迁移数据、回滚。
- Alembic 用版本化脚本记录每一步 schema 变更。

**本项目**：即使本阶段没有业务表，也先建立 `0001_initial` 空迁移，
把迁移链路跑通。

**为什么**：

- 多人/多环境必须能重现数据库结构；
- 线上变更需要审阅、回滚、审计；
- 空迁移能验证 `env.py`、连接、版本表是否正确，而不提前设计错误 schema。

**坑**：

- 不要在生产直接 `create_all`；
- 迁移脚本一旦共享，不要随意改写历史版本。

---

## 2. Alembic 初始化后的目录

```text
backend/
├── alembic.ini
└── alembic/
    ├── env.py            运行时入口
    ├── script.py.mako    新迁移模板
    ├── README
    └── versions/
        └── 0001_initial_initial_schema.py
```

`alembic.ini` 里的关键配置：

```ini
script_location = %(here)s/alembic
prepend_sys_path = .
```

- `%(here)s` 表示 ini 文件所在目录；
- `prepend_sys_path = .` 让从 `backend/` 启动时能 import `app`。

---

## 3. `env.py` 做四件事

1. 读取 `alembic.ini` 的日志配置；
2. 把项目的数据库 URL 注入 Alembic；
3. 指定 `target_metadata`；
4. 在 online/offline 模式下执行迁移。

**本项目关键代码**：

```python
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.config import settings
from app.db.base import Base
import app.models  # noqa: F401

config.set_main_option(
    "sqlalchemy.url",
    settings.sqlalchemy_database_uri.replace("%", "%%"),
)
target_metadata = Base.metadata
```

**为什么**：

- `sys.path`：保证从 `backend/` 运行时能找到 `app`；
- `import app.models`：让未来模型注册到 `Base.metadata`；
- `%` 转义：`configparser` 会把 `%` 当插值符号，密码里有 `%` 会报错；
- URL 来自环境变量，`alembic.ini` 里的占位 URL 不会被实际使用。

**坑**：

- 不导入模型，`--autogenerate` 会生成空迁移；
- 从项目根目录运行 `alembic` 可能找不到 `alembic.ini`；
  应在 `backend/` 下执行，或显式 `-c backend/alembic.ini`；
- 修改 `.env` 后 Alembic 进程要重启/重新执行命令。

---

## 4. 常用命令

在 `backend/` 下：

```bash
# 应用全部迁移
alembic upgrade head

# 当前版本
alembic current

# 历史
alembic history --verbose

# 回退一个版本
alembic downgrade -1

# 新建空迁移
alembic revision -m "add users table"

# 根据模型自动生成
alembic revision --autogenerate -m "add users table"
```

**本项目实际执行**：

```bash
alembic revision -m "initial schema" --rev-id 0001_initial
alembic upgrade head
alembic current
```

结果：

```text
0001_initial (head)
```

---

## 5. `alembic_version` 表

执行 `upgrade head` 后，数据库会出现：

```sql
CREATE TABLE alembic_version (
  version_num VARCHAR(32) NOT NULL,
  PRIMARY KEY (version_num)
);
```

当前只有 `0001_initial`。Alembic 用这张表判断“现在到哪一步”，
所以不要手工改它。

**坑**：

- 删除该表会被认为“从未迁移”，再 upgrade 可能重复建表；
- 多环境要保证版本一致；
- 回退生产前要先备份。

---

## 6. 空迁移的意义

`0001_initial_initial_schema.py` 的 `upgrade()` / `downgrade()` 是空的：

```python
def upgrade() -> None:
    pass

def downgrade() -> None:
    pass
```

**为什么**：

- 验证迁移命令、连接、版本表；
- 不提前创建可能错误的业务表；
- 下一阶段第一张业务表从 `0002` 开始，历史清晰。

**坑**：

- 空迁移不是“没做事”，它创建了版本记录；
- 不要把它删掉后重来，除非数据库也重建。

---

## 7. MySQL 的 DDL 与事务

Alembic 日志会提示：

```text
Will assume non-transactional DDL.
```

**为什么**：

- MySQL 的 DDL（CREATE/ALTER）会隐式提交，不能像 PostgreSQL 那样整体回滚；
- 迁移失败时可能留下“执行了一半”的表/索引。

**实践**：

- 迁移脚本尽量小而单一；
- 上线前在测试库演练；
- 重要变更先备份；
- 不把数据迁移和结构变更混在一个巨大脚本里。

---

## 8. 新增模型的标准流程

1. `app/models/user.py` 定义模型，继承 `Base`；
2. 在 `app/models/__init__.py` 导入：

```python
from app.models.user import User
__all__ = ["Base", "User"]
```

3. 生成迁移：

```bash
alembic revision --autogenerate -m "add users table"
```

4. **人工检查**生成的迁移（索引、字符集、外键、默认值）；
5. `alembic upgrade head`；
6. 验证 `alembic downgrade -1` 能回退；
7. 再 `upgrade head` 回到最新。

**坑**：

- autogenerate 不是万能的：列重命名会被识别为“删旧建新”；
- 索引名、外键名要稳定；
- 生成后一定读一遍脚本，不要盲跑。

---

## 9. 与 Docker 的配合

容器首次启动只会创建空数据库；**不会自动执行 Alembic**。
启动顺序应是：

```bash
docker compose up -d mysql
# 等待健康检查通过
cd backend
alembic upgrade head
uvicorn app.main:app
```

**坑**：

- 后端比 MySQL 先启动会连接失败；
- 多副本同时跑迁移会争抢版本表，应在部署流程中只跑一次；
- 未来可以用独立的 migration job。

---

## 本篇自测汇总

1. `create_all()` 和 Alembic 的根本区别是什么？
2. `target_metadata` 为空会导致什么后果？
3. 为什么 URL 里的 `%` 要替换成 `%%`？
4. MySQL 迁移失败为什么可能“只改了一半”？
5. 为什么本阶段要保留一个空迁移？