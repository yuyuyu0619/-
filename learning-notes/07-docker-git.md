# Docker Compose 与 Git 知识点

对应文件：`docker-compose.yml`、`.gitignore`、`.env.example`。

---

## 1. Docker 的基本对象

| 概念 | 一句话 |
|---|---|
| Image | 只读模板，例如 `mysql:8.0` |
| Container | 镜像的运行实例 |
| Volume | 持久化数据，删除容器不丢 |
| Port mapping | 把容器端口映射到宿主机 |
| Network | 容器之间的虚拟网络 |

**本项目**：只运行一个 MySQL 容器，前后端仍在宿主机用本地命令启动。

**为什么**：

- 脚手架阶段减少变量，先保证数据库可复现；
- 前后端热更新用本地命令更快；
- 后续再容器化后端/前端。

---

## 2. Compose 文件结构

```yaml
services:
  mysql:
    image: mysql:8.0
    container_name: speakup-mysql
    restart: unless-stopped
    command:
      - --character-set-server=utf8mb4
      - --collation-server=utf8mb4_unicode_ci
    environment:
      MYSQL_ROOT_PASSWORD: ...
      MYSQL_DATABASE: ...
      MYSQL_USER: ...
      MYSQL_PASSWORD: ...
    ports:
      - "${MYSQL_PORT:-3306}:3306"
    volumes:
      - mysql_data:/var/lib/mysql
    healthcheck: ...
volumes:
  mysql_data:
```

**为什么**：

- `--character-set-server` 保证新库默认 utf8mb4；
- `volumes` 保证 `docker compose down` 后数据还在；
- `restart: unless-stopped` 让开发机重启后自动拉起；
- `healthcheck` 让上层知道 MySQL 是否真的可用，而不是容器“启动了”。

**坑**：

- `docker compose down -v` 会删除 volume，**数据全没**；
- 宿主机 3306 已占用时，必须改 `MYSQL_PORT=3307`；
- `container_name` 固定后，再起第二个同名容器会冲突。

---

## 3. 环境变量插值与 `$$`

**本项目**：

```yaml
MYSQL_ROOT_PASSWORD: ${MYSQL_ROOT_PASSWORD:?请在 .env 中设置}
```

- `${VAR:?message}`：变量缺失时直接报错，避免空密码启动；
- `${MYSQL_PORT:-3306}`：缺失时用默认值；
- healthcheck 里：

```yaml
test: ["CMD-SHELL", "mysqladmin ping -uroot -p$$MYSQL_ROOT_PASSWORD"]
```

`$$` 转义成容器内的 `$`，让 shell 在容器里读取环境变量；
如果写 `${MYSQL_ROOT_PASSWORD}`，Compose 会在宿主机就替换掉。

**为什么**：

- 密码只放 `.env`，不进镜像、不进 Git；
- 缺失配置时快速失败。

**坑**：

- Compose 默认读取项目根目录 `.env`；
- `.env` 里值含 `#`、空格时要注意引号；
- 不要把 `.env` 复制进镜像。

---

## 4. 端口映射与健康检查

```yaml
ports:
  - "3307:3306"
```

含义：宿主机 3307 → 容器 3306。

**为什么**：

- 宿主机 3306 可能已有 MySQL；
- 容器内 MySQL 始终监听 3306，不需要改。

healthcheck：

```yaml
interval: 10s
timeout: 5s
retries: 10
start_period: 30s
```

- `start_period` 给首次初始化留时间；
- 健康状态可用 `docker compose ps` 或 `docker inspect` 查看。

**坑**：

- 端口映射不是“改容器端口”，容器内还是 3306；
- 健康检查命令里的密码也需要转义；
- 首次启动初始化较慢，不要立即连库。

---

## 5. 本项目 Docker 的实际状态

- 本机**没有 Docker CLI**：`docker: command not found`；
- `docker-compose.yml` 已编写，但**没有执行验证**；
- MySQL 启动与连接验证使用本机 3307 隔离实例完成；
- 3306 的 MySQL88 服务未被修改。

**学习点**：

- “写了配置”和“验证过配置”是两件事；
- 环境缺失时要如实记录，不要假装通过；
- 有 Docker 后应补跑：

```bash
docker compose config     # 语法与变量检查
docker compose up -d mysql
docker compose ps
docker compose logs mysql
```

---

## 6. `.gitignore` 与敏感文件

**本项目忽略**：

```gitignore
.env
.env.*
!.env.example
!frontend/.env.example

node_modules/
dist/
.venv/
__pycache__/
.pytest_cache/
```

**为什么**：

- `.env` 含密码；
- 依赖和构建产物体积大、可重建；
- Python 缓存不应入库。

**验证**：

```bash
git check-ignore -v .env
git check-ignore -v backend/.venv
git check-ignore -v frontend/node_modules
```

**坑**：

- `.env.example` 要用 `!` 重新包含；
- 已经提交过的 `.env` 需要 `git rm --cached` 并轮换密码；
- `.gitignore` 对已跟踪文件无效。

---

## 7. Git 初始化与分支

**本项目**：

```bash
git init -b main
```

只初始化，**没有提交**。

**为什么**：

- 先建立仓库与忽略规则；
- 是否提交由项目负责人决定；
- 不擅自创建 commit。

**分支建议**：

| 分支 | 用途 |
|---|---|
| `main` | 稳定可运行 |
| `feat/xxx` | 新功能 |
| `fix/xxx` | 修复 |
| `docs/xxx` | 文档 |
| `chore/xxx` | 工程 |

**提交信息**：

```text
feat: add speech recording endpoint
fix: handle expired mysql connection
docs: add alembic guide
test: cover health error envelope
```

**坑**：

- 一个提交混多个主题，回滚困难；
- 提交前不跑测试；
- 把 `.env`、密钥、数据库导出文件提交上去。

---

## 8. 常用 Docker 命令

```bash
docker compose up -d mysql        # 后台启动
docker compose ps                 # 状态/健康
docker compose logs -f mysql      # 日志
docker compose exec mysql mysql -u... -p... speakup
docker compose stop mysql         # 停止，保留容器
docker compose down               # 删除容器，保留 volume
docker compose down -v            # 连 volume 一起删除（危险）
```

**坑**：

- `down` 和 `down -v` 差别很大，生产慎用；
- 容器内时区默认 UTC，需要 `TZ` 环境变量；
- MySQL 初始化只在空数据目录时执行，改密码环境变量不会自动改已有库。

---

## 9. 本项目 Git 实际配置

- 仓库分支：`main`
- 本地身份：`SpeakUp Dev <dev@speakup.local>`（只写入本仓库）
- 初始提交：`chore: initialize SpeakUp project scaffold`
- 提交文件：77 个
- 尚未配置 remote（没有推送到 GitHub/Gitee）

换行策略由 `.gitattributes` 统一：

```text
* text=auto eol=lf
*.bat text eol=crlf
*.cmd text eol=crlf
```

为什么：

- Python/TS/Markdown 统一 LF，避免跨平台 diff 噪音；
- Windows 批处理必须 CRLF；
- 本地 `core.autocrlf=false`，让 `.gitattributes` 说了算。

提交前检查：

```bash
git status --short
git diff --cached --name-only | grep -E '(\.env$|node_modules/|\.venv/|dist/)'
git grep --cached -n "真实密码"
```

本项目首次提交前实际执行过：

```bash
git add --renormalize .
git add -A
git commit -m "chore: initialize SpeakUp project scaffold"
```

**坑**：

- 只加 `.gitignore` 不够，已经 staged 的 `.env` 仍会被提交；
- 换行策略要在第一次提交前定好，后期改会导致大量“无意义改动”；
- 提交前一定看 `git status`，不要 `git add -A` 后闭眼提交。

### 远程仓库与推送排障

- 远程：`origin → https://github.com/yuyuyu0619/-.git`
- 远端初始只有一个 `# -` 的 README，本地用 `git merge -s ours` 保留完整 README，
  同时把远端提交保留为祖先。
- 认证：Git Credential Manager 2.6.1，账号 `yuyuyu0619`。
- 实际故障：`git push` 卡住，`GIT_TRACE=1` 显示：

```text
schannel: failed to receive handshake, SSL/TLS connection failed
```

这是 Windows Git 使用 schannel 时的 TLS 握手问题，不是账号密码错误。

解决：

```bash
git config http.sslBackend openssl
git push -u origin main
```

推送成功后：

```text
3df278d..2473446  main -> main
```

注意：

- 这是仓库级配置，只影响当前项目；
- 不要用 `GIT_SSL_NO_VERIFY=true` 绕过证书校验；
- 如果换网络/代理后仍失败，先看 `GIT_TRACE=1` 的具体报错。

## 本篇自测汇总

1. 为什么 `docker compose down` 不会丢数据，而 `down -v` 会？
2. healthcheck 和“容器运行中”有什么区别？
3. 为什么 healthcheck 里要写 `$$MYSQL_ROOT_PASSWORD`？
4. 3307:3306 中两个端口分别指什么？
5. 已经提交过 `.env` 后，只加 `.gitignore` 为什么不够？