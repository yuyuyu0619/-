# SpeakUp 学习笔记

> 这个目录不是产品文档，而是“边做边学”的笔记本。
> 每完成一个开发任务，就把新学到的知识、踩过的坑、验证方式记录到这里。

## 使用规则

每完成一个任务，固定做四件事：

1. 在 `00-task-log.md` 末尾追加一条任务记录（做了什么、跑了什么命令、结果如何）。
2. 把新知识点写进对应的分类文件；不要只贴代码，要写清“为什么”。
3. 如果出现新领域，创建新的 `NN-topic.md`，并更新本页索引。
4. 不记录任何真实密码、Token、API Key；示例统一用 `<password>`。

## 分类索引

| 文件 | 内容 | 本次任务涉及 |
|---|---|---|
| [00-task-log.md](00-task-log.md) | 按时间记录每个任务 | 全部 |
| [01-python.md](01-python.md) | Python 3.11+、venv、包与导入、类型、生成器、配置缓存 | 后端环境、配置、依赖注入 |
| [02-fastapi.md](02-fastapi.md) | FastAPI、路由、CORS、统一响应、异常、TestClient | 后端 API |
| [03-database-mysql-sqlalchemy.md](03-database-mysql-sqlalchemy.md) | MySQL、utf8mb4、DSN、Engine、Session、连接测试 | 数据库连接 |
| [04-alembic.md](04-alembic.md) | 迁移、env.py、upgrade/current、版本表 | 初始迁移 |
| [05-react-typescript.md](05-react-typescript.md) | React 18、Hooks、TypeScript、类型检查 | 欢迎页、健康状态 |
| [06-vite-antd-axios.md](06-vite-antd-axios.md) | Vite 代理、环境变量、Ant Design、Axios | 前后端联调 |
| [07-docker-git.md](07-docker-git.md) | Docker Compose、MySQL 容器、Git 与 .gitignore | 工程配置 |
| [08-architecture-testing.md](08-architecture-testing.md) | 模块化单体、分层、统一契约、测试与验收 | 全项目 |
| [09-linux-vmware.md](09-linux-vmware.md) | VMware、VMX、NAT、RHEL 9 安装要点 | 虚拟机环境 |
| [10-git-tutorial.md](10-git-tutorial.md) | Git 日常使用、分支、回退、远程排障 | 版本管理 |
| [_template.md](_template.md) | 新知识点的书写模板 | 辅助 |

## 一条知识点怎么写

每个知识点尽量包含五部分：

1. **是什么**：一句话定义。
2. **本项目哪里用到**：文件或命令，方便回看。
3. **为什么这样做**：设计原因或原理。
4. **常见坑**：真实踩过或容易踩的。
5. **自测问题**：能用自己的话回答，才算学会。

模板见 [_template.md](_template.md)。

## 回答与记录约定

- 每次回答涉及代码/命令时，先讲文件作用，再给代码，再解释关键行、输入输出和边界。
- 每次任务完成后更新 `00-task-log.md` 和对应分类笔记；没完成的任务不写成已完成。
- 只记录实际执行并验证过的结果；未执行要注明原因。

## 推荐阅读顺序

第一次读：

```
README（本页）
 → 00-task-log（知道做了什么）
 → 01-python
 → 02-fastapi
 → 03-database-mysql-sqlalchemy
 → 04-alembic
 → 05-react-typescript
 → 06-vite-antd-axios
 → 07-docker-git
 → 08-architecture-testing
 → 09-linux-vmware
 → 10-git-tutorial
```

需要查某个文件具体做什么时，看配套的
[文件地图](../docs/FILE_MAP.md)。

之后复习时，按任务日志里的“新知识点”链接跳转即可。

## 复习方法

- 先看任务日志，回忆当时的目标和报错。
- 再看分类笔记里的“为什么”和“常见坑”。
- 最后回答每篇末尾的自测题；答不上来就回到对应代码。
- 不要背代码，记“边界条件”和“为什么选它”。