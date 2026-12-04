# 任务日志

> 规则：新任务追加到文件末尾，不覆盖历史。
> 每条记录包含：目标、产出、实际命令、验证结果、新知识点、遗留问题。

---

## 2026-12-02 · 任务 01：从零搭建 SpeakUp v0.1 空框架

### 目标

搭建 React + TypeScript 前端、FastAPI 后端、MySQL + Alembic、Docker Compose、
统一响应与健康检查，并打通前后端。**只搭骨架，不写业务功能。**

### 产出

- `frontend/`：Vite + React 18 + TS + Ant Design + Router + Axios
- `backend/`：FastAPI 分层结构、CORS、统一响应、异常处理、DB 会话、健康检查
- `backend/alembic/`：初始空迁移 `0001_initial`
- `backend/tests/`：健康检查、统一错误、MySQL 连接测试
- `docker-compose.yml`：MySQL 8.0 服务
- `docs/`、`README.md`、`.env.example`、`.gitignore`
- Git 仓库初始化在 `main`，未提交

### 实际执行的命令（节选）

```bash
# 前端
npm install
npm install @ant-design/icons
npm run build

# 后端
py -3.13 -m venv .venv
.venv/Scripts/pip install -r requirements-dev.txt
.venv/Scripts/python -m pytest tests/test_health.py
.venv/Scripts/python -m app.db.test_connection
.venv/Scripts/alembic upgrade head
.venv/Scripts/alembic current
.venv/Scripts/python -m pytest

# 启动验证
uvicorn app.main:app --host 127.0.0.1 --port 8000
npm run dev -- --port 5173
curl http://127.0.0.1:8000/api/v1/health
curl http://127.0.0.1:5173/api/v1/health
```

### 验证结果

| 项目 | 结果 |
|---|---|
| 前端启动 / 构建 | 通过 |
| 后端启动 | 通过 |
| MySQL 8.0.40 启动 | 通过（隔离实例 3307） |
| 后端连接 MySQL | 通过（`Database connection OK`） |
| Alembic `upgrade head` | 通过，版本 `0001_initial` |
| 健康检查 JSON | 与要求完全一致 |
| 前端调用后端 | 浏览器渲染“连接成功” |
| 后端关闭时 | 渲染“连接失败 / HTTP 500” |
| CORS | 返回正确 `Access-Control-Allow-Origin` |
| pytest | 有 DB：3 passed；无 DB：2 passed, 1 deselected |
| Docker Compose | **未执行**：本机没有 Docker CLI |

### 环境事实

- Python 默认 3.10，实际用 `py -3.13` 建 venv。
- 本机 3306 已有 MySQL88 服务且需要密码，未修改；验证使用 3307 隔离实例。
- Docker 未安装，`docker-compose.yml` 只完成编写，未启动验证。
- 没有创建 `.env`，避免编造数据库密码。

### 新知识点

- Python 环境与包：`01-python.md`
- FastAPI 分层与统一响应：`02-fastapi.md`
- MySQL / SQLAlchemy：`03-database-mysql-sqlalchemy.md`
- Alembic：`04-alembic.md`
- React / TS：`05-react-typescript.md`
- Vite / AntD / Axios：`06-vite-antd-axios.md`
- Docker / Git：`07-docker-git.md`
- 架构与测试：`08-architecture-testing.md`

### 遗留问题

1. 需要在有 Docker 的环境执行 `docker compose up -d mysql` 并记录结果。
2. 需要为开发机创建正式 `speakup` 数据库用户并生成 `.env`。
3. Ant Design 使前端产物约 804KB，后续可做代码分包。
4. 下一阶段才能设计业务表，当前库中只有 `alembic_version`。

---

## 2026-12-02 · 任务 02：建立学习笔记体系

### 目标

把“边做边学”固化为项目约定：每个任务完成后，按分类记录知识、命令、坑和验证。

### 产出

- `learning-notes/README.md`：索引、记录规则、阅读顺序
- `learning-notes/00-task-log.md`：本文件
- `01`–`08` 分类笔记
- `_template.md`：知识点模板
- 根目录 `AGENTS.md`：给后续协作者/Agent 的固定约定
- `README.md` 与 `docs/DEVELOPMENT.md` 增加学习笔记入口和规则

### 新知识点

- 知识管理：按“概念 → 本项目位置 → 为什么 → 坑 → 自测”组织，比按时间堆笔记更适合复习。
- 工程约定要写进仓库文件，而不是只停留在对话里。
- 写笔记时回头检查代码，发现 DSN 拼接对空格使用 `quote_plus` 不合适，
  已改为 `quote(..., safe="")`，并重新跑通非数据库测试。

### 下一步

- 下一阶段开始前，先补数据库正式账号和 `.env`。
- 每完成一个功能（例如登录、录音上传），继续在任务日志追加一条。

---

## 2026-12-02 · 任务 03：确认框架可支撑项目 + 生成文件地图

### 目标

回答“当前框架能否搭起一个项目”，并生成一份逐文件职责说明，方便后续开发和复习。

### 产出

- `docs/FILE_MAP.md`：逐文件/目录职责、按任务找文件、请求路径、新增文件放置规则
- `README.md` 增加文件地图入口
- `AGENTS.md` 增加“新增/移动文件时同步文件地图”的约定
- `learning-notes/README.md` 增加配套文档链接

### 验证结果

- 文档内部相对链接检查通过（无失效链接）
- 未修改业务代码，未重新执行构建/测试；本次只新增/更新文档

### 新知识点

- 文件地图不仅解释“是什么”，还要写“什么时候改、改哪里”，才能降低维护成本。
- 文档入口要从根 README 和学习笔记双向可达，避免孤岛文件。

### 遗留问题

- 文件地图需要在后续新增文件时持续维护，否则会过期。

---

## 2026-12-03 · 任务 04：创建 RHEL 9.4 虚拟机

### 目标

在 VMware Workstation 中添加一台 Red Hat Enterprise Linux 9 64 位虚拟机。

### 产出

- VM：`RHEL 9.4 64-bit`
- 路径：`D:\VMs\RHEL9-64\RHEL9-64.vmx`
- 配置：2 vCPU / 4GB RAM / 40GB 磁盘 / NAT / ISO 已挂载
- 学习笔记：`09-linux-vmware.md`

### 实际执行的命令（节选）

```bat
vmcli.exe VM Create -n "RHEL9-64" -d "D:/VMs" -c rhel9-64
vmware-vdiskmanager.exe -x 40GB "D:\VMs\RHEL9-64\RHEL9-64.vmdk"
vmcli.exe "D:\VMs\RHEL9-64\RHEL9-64.vmx" ConfigParams query
```

### 验证结果

- VMX 配置解析成功；
- 磁盘扩容成功；
- ISO 路径存在（11GB DVD 镜像）；
- VMware 已打开该 VM，窗口标题为 `RHEL 9.4 64-bit`；
- VM 当前**未开机**，系统尚未安装。

### 新知识点

- VMware `vmcli` 创建 VM；
- 中文路径导致 `vmcli` 代码页错误，改用 `D:\VMs`；
- VMX 手工配置 CPU/内存/磁盘/光驱/NAT；
- 磁盘扩容与 guest 内扩分区的区别；
- RHEL 安装介质与订阅源的区别。

### 遗留问题

- 需要开机完成 RHEL 9.4 安装；
- 安装后验证 NAT 网络、`open-vm-tools`、订阅源；
- 安装完成后创建快照。

---

## 2026-12-04 · 任务 05：配置 Git 版本管理

### 目标

把 SpeakUp 纳入 Git 版本管理，建立可用的首次提交和忽略规则。

### 产出

- 仓库分支：`main`
- 本地身份：`SpeakUp Dev <dev@speakup.local>`
- 新增 `.gitattributes`：代码 LF、`.bat/.cmd` CRLF
- 初始提交：`chore: initialize SpeakUp project scaffold`
- 提交文件：77 个

### 实际执行的命令（节选）

```bash
git config user.name "SpeakUp Dev"
git config user.email "dev@speakup.local"
git config core.autocrlf false
git add --renormalize .
git add -A
git commit -m "chore: initialize SpeakUp project scaffold"
```

### 验证结果

- `git status` 干净；
- 未跟踪 `.env`、`.venv`、`node_modules`、`dist`；
- 暂存区无真实密码/私钥；
- 提交前后端 `pytest -m "not integration"`：2 passed；
- 前端 `npm run build`：通过。

### 新知识点

- `.gitignore` 与 `git add` 的顺序；
- `.gitattributes` 控制换行符；
- 仓库级 Git 身份与全局身份的区别；
- 初始提交前先做 secret scan 和大文件检查。

### 遗留问题

- 尚未配置远程仓库（GitHub/Gitee），需要用户提供仓库地址；
- 当前身份是通用本地身份，后续可改。`git commit --amend --reset-author` 只适合只有一次提交时。

---

## 2026-12-04 · 任务 06：配置 GitHub 远程仓库

### 目标

把本地 `main` 推送到 GitHub 仓库 `https://github.com/yuyuyu0619/-`。

### 产出

- 远程：`origin` 指向上述仓库
- 本地 `main` 跟踪 `origin/main`
- 远端初始 `Initial commit` 保留在历史中
- 本地 3 个提交已推送

### 实际执行 / 遇到的问题

1. `git fetch origin` 成功，远端只有一个 `# -` README；
2. 用 `git merge -s ours origin/main --allow-unrelated-histories` 保留本地完整 README；
3. 第一次 `git push` 长时间无输出；
4. `GIT_TRACE=1` 定位到：

```text
schannel: failed to receive handshake, SSL/TLS connection failed
```

5. 切换 TLS 后端后推送成功：

```bash
git config http.sslBackend openssl
git push -u origin main
```

### 验证结果

- `git status`：`main...origin/main`，干净；
- 本地 HEAD 与 `origin/main` 都是 `2473446`；
- GitHub 账号已由 Git Credential Manager 保存（未记录任何密码/Token）。

### 新知识点

- 远端已有初始提交时，不要直接 force push；
- `-s ours` 可以在保留历史的同时采用本地文件树；
- Windows Git 的 schannel 握手失败可以改用 OpenSSL 后端；
- 排障先用 `GIT_TRACE=1` 定位阶段，不要盲目重试。

### 遗留问题

- 后续每次推送前先 `git pull`；
- 建议下一阶段开始使用 `feat/*` 分支和 Pull Request。

---

## 2026-12-04 · 任务 07：编写 Git 使用教程

### 目标

把 Git 的日常使用、分支、回退和远程排障整理成一份可随时查阅的教程。

### 产出

- `learning-notes/10-git-tutorial.md`
- 更新 `learning-notes/README.md` 索引与阅读顺序
- 更新 `docs/FILE_MAP.md`
- 根 `README.md` 增加教程入口

### 内容范围

- Git 工作区/暂存区/本地仓库/远程模型
- 本项目实际配置（身份、origin、OpenSSL 后端）
- 日常五步、提交信息规范
- 分支与 PR
- 撤销与回退
- `.gitignore` / `.gitattributes`
- 推送握手失败、认证、non-fast-forward、冲突、误提交 `.env`
- 速查表与三道练习（不附答案）

### 验证结果

- 文档相对链接检查通过；
- 未修改代码，不需要重新构建/跑测试。

### 新知识点

- 教程要绑定真实仓库路径、远程地址和实际故障，才有可操作性；
- 撤销操作必须区分“是否已推送”，避免教用户直接 `reset --hard`。

### 遗留问题

- 后续出现新的 Git 问题时，把案例补进教程的“常见问题”章节。