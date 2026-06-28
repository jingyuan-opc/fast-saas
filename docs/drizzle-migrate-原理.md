1. pnpm db:generate
在drizzle目录下生成数据库迁移脚本及相关元数据，meta/_journal.json中生成对应的条目，其中when是时间戳，tag是迁移脚本的文件名
`generate` 命令会触发一系列事件：

它会读取您的 Drizzle schema 文件，并生成 schema 的 JSON 快照。
它会读取您之前的迁移文件夹，并将当前 JSON 快照与最新快照进行比较。
根据 JSON 差异，它将生成 SQL 迁移。
将 `migration.sql` 和 `snapshot.json` 保存在迁移文件夹中。

2. pnpm db:migrate

migrate 命令会触发一系列事件

读取迁移文件夹并读取所有 .sql 迁移文件
连接到数据库并从 drizzle 迁移日志表中获取条目
根据以前应用的迁移，它将决定要运行哪些新迁移
运行 SQL 迁移并将应用的迁移记录到 drizzle 迁移表中


数据表__drizzle_migrations中执行过的迁移脚本会生成一条记录，hash是迁移脚本的内容的哈希值，使用shasum -a 256 0002_cute_the_hunter.sql可得到，when是meta/_journal.json中的时间戳
读取所有迁移文件，生成hash值，根据hash值与meta/_journal.json中的when值与__drizzle_migrations表中的记录进行比较，确定要执行哪些迁移


