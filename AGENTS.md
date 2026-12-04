# SpeakUp 项目约定

## 项目

- 定位：AI 演讲与沟通能力训练平台
- 技术栈：React + TypeScript + Vite + Ant Design / FastAPI + SQLAlchemy + MySQL
- 当前阶段：v0.1 空框架，只允许工程骨架、健康检查、配置、迁移、文档

## 每完成一个任务，必须做

1. 在 `learning-notes/00-task-log.md` 末尾追加一条任务记录：
   目标、产出、实际命令、验证结果、新知识点、遗留问题。
2. 把新知识写进 `learning-notes/` 对应的分类文件：
   Python / FastAPI / 数据库 / Alembic / React / Vite / Docker / 架构测试。
3. 如果是新领域，创建新的 `NN-topic.md`，并更新 `learning-notes/README.md` 索引。
4. 任务记录里只写“实际执行并验证过”的结果；没跑就写“未执行”及原因。
5. 不记录任何真实密码、Token、API Key；示例用 `<password>`。
6. 新增、移动或删除文件时，同步更新 `docs/FILE_MAP.md`。

## 教学回答约定

- 涉及代码或命令时，先说明文件位置与目的，再给代码；解释关键行、输入输出、边界条件和安全点。
- 不逐行解释第三方框架内部源码，只讲本项目用到的概念与调用关系。
- 一次只推进一个明确的小任务；没有验收反馈，不进入下一阶段。
- 修改文件时说明路径、修改位置，以及是局部修改还是整文件替换。
- 不假装执行过用户电脑上的命令；没跑就写“未执行”。

## 代码约定

- 不在 `main.py` 堆业务；路由 → service → model/db 分层。
- 所有接口使用统一响应信封 `{ code, message, data }`。
- 数据库密码只放 `.env` / 部署 Secret；`.env` 不提交。
- 前端请求统一走 `src/services/`，不在组件里直接写 Axios。
- 本阶段不要提前实现注册登录、录音、AI 分析、会员等业务。

## 验证约定

- 后端：`pytest`；无数据库时 `pytest -m "not integration"`。
- 前端：`npm run build`。
- 联调：真实启动前后端，验证成功与失败两条路径。
- 不伪造命令输出或测试结果。