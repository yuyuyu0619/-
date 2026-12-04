# 数据库与迁移

## 1. 版本与字符集

- MySQL 8.0+
- 存储引擎：InnoDB（MySQL 默认）
- 字符集：`utf8mb4`
- 排序规则：`utf8mb4_unicode_ci`
- 数据库名：`speakup`

Docker 服务通过启动参数强制：

```yaml
command:
  - --character-set-server=utf8mb4
  - --collation-server=utf8mb4_unicode_ci
```

## 2. 连接配置

后端从环境变量读取连接信息（见 `.env.example`）：

```ini
MYSQL_HOST=127.0.0.1
MYSQL_PORT=3306
MYSQL_DATABASE=speakup
MYSQL_USER=speakup
MYSQL_PASSWORD=你的密码
```

也可以直接提供完整 DSN（优先级最高）：

```ini
DATABASE_URL=mysql+pymysql://speakup:password@127.0.0.1:3306/speakup?charset=utf8mb4
```

拼接逻辑在 `backend/app/core/config.py`：

```
mysql+pymysql://{user}:{password}@{host}:{port}/{database}?charset=utf8mb4
```

用户名、密码、库名都会做 URL 编码，避免特殊字符破坏 DSN。

> 密码只放在 `.env` 或部署平台的 Secret 中，不写进代码，不提交到 Git。

## 3. 启动 MySQL

### 3.1 Docker Compose

```bash
cp .env.example .env      # 填写 MYSQL_PASSWORD / MYSQL_ROOT_PASSWORD
docker compose up -d mysql
docker compose ps
docker compose logs -f mysql
```

默认映射 `3306:3306`。若宿主机 3306 已被占用：

```ini
MYSQL_PORT=3307
```

然后后端 `.env` 同步改成 `MYSQL_PORT=3307`。

Compose 已配置健康检查：

```bash
docker inspect --format='{{json .State.Health}}' speakup-mysql
```

### 3.2 本机已有 MySQL

使用 root 执行 `scripts/init_mysql.sql`，先把 `__PASSWORD__` 替换成 `.env` 里的
`MYSQL_PASSWORD`：

```bash
mysql -uroot -p < scripts/init_mysql.sql
```

等价 SQL：

```sql
CREATE DATABASE IF NOT EXISTS speakup
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS 'speakup'@'%' IDENTIFIED BY '你的密码';
ALTER USER 'speakup'@'%' IDENTIFIED BY '你的密码';
GRANT ALL PRIVILEGES ON speakup.* TO 'speakup'@'%';
FLUSH PRIVILEGES;
```

## 4. 连接测试

```bash
cd backend
python -m app.db.test_connection
```

成功输出：

```
Database connection OK
```

对应测试文件：`backend/tests/test_db.py`。

## 5. Alembic 使用

### 5.1 目录

```
backend/
├── alembic.ini
└── alembic/
    ├── env.py
    ├── script.py.mako
    └── versions/
        └── 0001_initial_initial_schema.py
```

`alembic/env.py` 会：

1. 读取 `app.core.config.settings`；
2. 把 `DATABASE_URL` / `MYSQL_*` 写入 Alembic 配置；
3. 使用 `Base.metadata` 作为 `target_metadata`；
4. 导入 `app.models`，确保未来模型被注册。

### 5.2 常用命令

在 `backend/` 下执行：

```bash
# 应用全部迁移
alembic upgrade head

# 回退一个版本
alembic downgrade -1

# 查看当前版本
alembic current

# 查看历史
alembic history --verbose

# 新建空迁移
alembic revision -m "add users table"

# 根据模型自动生成（未来有模型后）
alembic revision --autogenerate -m "add users table"
```

### 5.3 当前迁移

`0001_initial_initial_schema.py` 是 **空迁移**：

- `upgrade()` / `downgrade()` 不创建业务表；
- 执行后会生成 `alembic_version` 表，记录版本 `0001_initial`；
- 这是本阶段验证迁移链路的最小实现。

### 5.4 新增模型的标准流程

1. 在 `backend/app/models/` 新建模型并继承 `Base`；
2. 在 `backend/app/models/__init__.py` 中导入，确保 Alembic 能发现；
3. `alembic revision --autogenerate -m "describe change"`；
4. 人工检查生成的迁移（尤其索引、字符集、外键）；
5. `alembic upgrade head`；
6. 在测试库/本地库执行一次回退验证 `alembic downgrade -1`。

## 6. 常见问题

| 问题 | 处理 |
|---|---|
| `Can't connect to MySQL server` | 确认 MySQL 已启动、端口与 `.env` 一致 |
| `Access denied` | 检查用户/密码；确认用户对 `speakup.*` 有权限 |
| 3306 被占用 | Compose 改 `MYSQL_PORT=3307`；后端同步修改 |
| 中文乱码 | 确认库、表、连接串均为 `utf8mb4` |
| 迁移版本表缺失 | 执行 `alembic upgrade head` 会自动创建 `alembic_version` |
| 时间字段时区混乱 | 后续建模统一使用 UTC，展示层再转本地时区 |