# Git 使用教程（SpeakUp 版）

> 适用环境：Windows + PowerShell + 本项目 `D:\02_编程项目\SpeakUp`
> 目标：从“看懂当前状态”到能独立完成日常提交、分支、推送和回退。

---

## 0. 先确认你现在在哪

打开 PowerShell：

```powershell
cd D:\02_编程项目\SpeakUp
git status
git log --oneline --graph --all -8
```

当前项目状态：

- 分支：`main`
- 远程：`origin → https://github.com/yuyuyu0619/-.git`
- 本地与远端同步
- 工作区干净

如果 `git status` 显示：

```text
On branch main
Your branch is up to date with 'origin/main'.
nothing to commit, working tree clean
```

说明一切正常。

---

## 1. Git 是什么

Git 是**本地版本控制系统**：它把文件在某个时刻的状态保存成一次“提交（commit）”。
GitHub 是**远程仓库**，用来备份和协作。

```text
工作区（你正在改的文件）
   │ git add
   ▼
暂存区（这次准备提交的改动）
   │ git commit
   ▼
本地仓库（.git，保存历史）
   │ git push
   ▼
GitHub（远程仓库）
```

关键理解：

- **没有 commit，就不算保存到 Git 历史**；
- **没有 push，GitHub 上就看不到**；
- `git status` 只告诉你状态，不改变任何东西。

---

## 2. 本项目的 Git 配置

查看配置：

```powershell
git config --get user.name
git config --get user.email
git config --get core.autocrlf
git config --get http.sslBackend
git remote -v
```

本项目当前使用：

| 配置 | 值 | 说明 |
|---|---|---|
| `user.name` | `SpeakUp Dev` | 仓库级作者名 |
| `user.email` | `dev@speakup.local` | 仓库级作者邮箱 |
| `core.autocrlf` | `false` | 换行交给 `.gitattributes` |
| `http.sslBackend` | `openssl` | 解决 Windows schannel 推送握手失败 |
| `origin` | `https://github.com/yuyuyu0619/-.git` | GitHub 远程 |

### 改成你自己的身份

```powershell
git config user.name "你的名字"
git config user.email "你的邮箱"
```

只影响当前仓库。改完后新提交会用新身份；已有提交不会自动变化。

---

## 3. 第一次初始化（本项目已完成，不用重做）

仅作为理解：

```powershell
git init -b main
git add .
git commit -m "chore: initialize project"
git remote add origin <仓库地址>
git push -u origin main
```

`-u` 把本地 `main` 和 `origin/main` 绑定，以后直接 `git push` 即可。

---

## 4. 日常五步

每次改完代码：

```powershell
cd D:\02_编程项目\SpeakUp

git status
git diff
git add <改动的文件>
git commit -m "feat: 描述这次改动"
git push
```

示例：

```powershell
git status
# modified: frontend/src/pages/HomePage.tsx

git diff
# 看具体改了哪几行

git add frontend/src/pages/HomePage.tsx
git commit -m "feat: update home page copy"
git push
```

### 为什么不用无脑 `git add .`

`git add .` 会把当前目录下所有未忽略的改动都加入暂存区。
文件多时容易把临时文件、调试代码一起提交。初学阶段建议**按文件名添加**。

---

## 5. 看懂 `git status` 和 `git log`

### 5.1 status

```text
On branch main
Your branch is up to date with 'origin/main'.
nothing to commit, working tree clean
```

- `On branch main`：当前分支；
- `up to date`：本地和远端一致；
- `working tree clean`：没有未提交改动。

常见状态：

```text
modified: README.md        # 已修改，未暂存
new file: notes.md         # 新文件，未跟踪
Changes to be committed    # 已 git add，等待 commit
```

### 5.2 log

```powershell
git log --oneline -5
git log --oneline --graph --all --decorate
```

- `HEAD -> main`：当前最新提交；
- `origin/main`：远端 `main` 的位置；
- `origin/HEAD`：远端默认分支；
- 如果看到 `Initial commit` 出现在前几行，是远端初始化提交，不是错误。

### 5.3 ahead / behind

```text
Your branch is ahead of 'origin/main' by 2 commits.
```

说明本地多了 2 个提交，需要 `git push`。

```text
Your branch is behind 'origin/main' by 1 commit.
```

说明远端有新提交，需要 `git pull`。

---

## 6. 提交信息规范

推荐 Conventional Commits：

| 前缀 | 用途 | 示例 |
|---|---|---|
| `feat:` | 新功能 | `feat: add user login API` |
| `fix:` | 修复 bug | `fix: handle expired token` |
| `docs:` | 文档 | `docs: update database guide` |
| `test:` | 测试 | `test: cover health endpoint` |
| `chore:` | 工程配置 | `chore: update dependencies` |
| `refactor:` | 重构 | `refactor: extract health service` |

要求：

- 一次提交只做一件事；
- 提交前先跑测试；
- 不提交 `.env`、密码、Token、数据库导出文件。

---

## 7. 分支与 Pull Request

### 7.1 为什么用分支

`main` 保持可运行；新功能在 `feat/*` 分支开发，验证后再合并。

### 7.2 创建一个功能分支

```powershell
git switch -c feat/user-table
```

改代码、测试、提交：

```powershell
git add <文件>
git commit -m "feat: add user table and migration"
git push -u origin feat/user-table
```

### 7.3 在 GitHub 发 PR

1. 打开 GitHub 仓库；
2. 会提示 `Compare & pull request`；
3. 填写标题和说明；
4. 创建 PR；
5. 检查无误后合并到 `main`。

### 7.4 合并后清理

```powershell
git switch main
git pull
git branch -d feat/user-table
```

---

## 8. 撤销与回退

### 8.1 丢弃工作区修改（未 add）

```powershell
git restore <文件>
```

危险：修改会丢失。

### 8.2 取消暂存（已 add，未 commit）

```powershell
git restore --staged <文件>
```

文件内容保留，只是回到“未暂存”。

### 8.3 撤销某次已经推送的提交（安全）

```powershell
git revert <commit-id>
git push
```

`revert` 会生成一个反向提交，适合已经推送的历史。

### 8.4 本地回退（谨慎）

```powershell
git reset --soft HEAD~1   # 撤销 commit，保留暂存
git reset --mixed HEAD~1  # 撤销 commit 和暂存，保留工作区
git reset --hard HEAD~1   # 撤销 commit 和修改，危险
```

`--hard` 会丢工作区修改，除非你确定。

### 8.5 不要轻易强推

```powershell
git push --force
```

会覆盖远端历史。确实需要时用：

```powershell
git push --force-with-lease
```

并先确认没有其他人依赖该分支。

---

## 9. 远程仓库

```powershell
git remote -v
git fetch origin
git pull
git push
```

- `fetch`：只下载远端变化，不合并；
- `pull`：下载并合并；
- `push`：上传本地提交。

修改远程地址：

```powershell
git remote set-url origin <新地址>
```

查看本地分支跟踪：

```powershell
git branch -vv
```

---

## 10. `.gitignore` 与 `.gitattributes`

### 10.1 `.gitignore`

本项目忽略：

```text
.env
node_modules/
.venv/
dist/
__pycache__/
.pytest_cache/
```

检查某文件为什么被忽略：

```powershell
git check-ignore -v .env
```

### 10.2 `.gitattributes`

控制换行符：

```text
* text=auto eol=lf
*.bat text eol=crlf
*.cmd text eol=crlf
```

避免 Windows 与 Linux 之间出现大量“只改换行”的 diff。

---

## 11. 常见问题

### 11.1 推送卡住，报 schannel 握手失败

现象：

```text
schannel: failed to receive handshake, SSL/TLS connection failed
```

解决：

```powershell
git config http.sslBackend openssl
git push
```

这是仓库级配置，只影响本项目。

### 11.2 提示登录 / 认证失败

```powershell
git credential-manager github list
git credential-manager github login
```

登录由 Git Credential Manager 保存，不要把密码或 Token 发到聊天里。

### 11.3 推送被拒绝 non-fast-forward

说明远端有新提交。先拉取：

```powershell
git pull --rebase
git push
```

不要直接 `--force`。

### 11.4 合并冲突

```text
CONFLICT (content): Merge conflict in README.md
```

处理顺序：

1. 打开冲突文件；
2. 找到 `<<<<<<<`、`=======`、`>>>>>>>`；
3. 保留正确内容，删除标记；
4. `git add <文件>`；
5. `git commit` 或 `git rebase --continue`。

### 11.5 误提交了 `.env`

```powershell
git rm --cached .env
git commit -m "chore: stop tracking .env"
```

然后**立刻更换泄露的密码/Token**。只删除文件不够，历史里仍然能查到。

### 11.6 想看某次提交改了什么

```powershell
git show <commit-id>
```

### 11.7 想临时保存当前修改

```powershell
git stash
git stash list
git stash pop
```

---

## 12. 实战练习（不附答案）

### 练习 1：完成一次标准提交

1. 修改 `README.md` 里的一句说明；
2. 用 `git status` 和 `git diff` 查看变化；
3. 提交并推送；
4. 在 GitHub 的 Commits 页面确认看到这次提交。

### 练习 2：用分支完成一个小功能

1. 创建 `feat/git-practice` 分支；
2. 新建 `docs/git-practice.md`，写三行内容；
3. 提交并推送该分支；
4. 在 GitHub 发起 PR；
5. 合并后删除本地和远端分支。

### 练习 3：撤销练习

1. 修改一个文件但不要提交，用 `git restore` 丢弃；
2. 修改后 `git add`，再用 `git restore --staged` 取消暂存；
3. 提交一次内容错误的修改，推送后用 `git revert` 撤销；
4. 用 `git log --oneline --graph` 解释每一步的结果。

---

## 13. 速查表

| 目的 | 命令 |
|---|---|
| 看状态 | `git status` |
| 看差异 | `git diff` |
| 看暂存差异 | `git diff --staged` |
| 添加文件 | `git add <文件>` |
| 提交 | `git commit -m "feat: ..."` |
| 推送 | `git push` |
| 拉取 | `git pull` |
| 历史 | `git log --oneline --graph --all` |
| 新建分支 | `git switch -c feat/xxx` |
| 切换分支 | `git switch main` |
| 合并 | `git merge feat/xxx` |
| 取消暂存 | `git restore --staged <文件>` |
| 丢弃修改 | `git restore <文件>` |
| 安全撤销提交 | `git revert <commit>` |
| 远程地址 | `git remote -v` |
| 忽略检查 | `git check-ignore -v <文件>` |

---

## 14. 官方资料

- [Pro Git 中文版](https://git-scm.com/book/zh/v2)
- [Git 官方文档](https://git-scm.com/docs)
- [GitHub Git 入门](https://docs.github.com/zh/get-started/using-git)

---

## 15. 记住一句话

> **先 `status`，再 `diff`，只 `add` 该加的，`commit` 说清楚，最后 `push`。**

养成这个顺序，比背命令更重要。