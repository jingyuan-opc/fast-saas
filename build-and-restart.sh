pnpm install
pnpm build
ps -ef|grep 'node /usr/local/fast-saas'|grep -v grep|awk '{print $2}'|xargs kill
nohup dotenvx run -- node /usr/local/fast-saas/.output/server/index.mjs &
