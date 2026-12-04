-- 手动初始化数据库模板
-- 使用前把 __PASSWORD__ 替换为 .env 中的 MYSQL_PASSWORD。
-- 不要把替换后的文件提交到 Git。

CREATE DATABASE IF NOT EXISTS speakup
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

CREATE USER IF NOT EXISTS 'speakup'@'%' IDENTIFIED BY '__PASSWORD__';
ALTER USER 'speakup'@'%' IDENTIFIED BY '__PASSWORD__';
GRANT ALL PRIVILEGES ON speakup.* TO 'speakup'@'%';
FLUSH PRIVILEGES;