#fast-saas 镜像构建Dockerfile
FROM node:24.11.1
USER root
ENV NODE_ENV=production
ENV HOST 0.0.0.0
RUN mkdir -p /usr/local/fast-saas
COPY . /usr/local/fast-saas
WORKDIR /usr/local/fast-saas
EXPOSE 3000
#RUN npm config set registry https://registry.npmmirror.com
RUN npm install -g pnpm
RUN pnpm install
RUN pnpm build
# 数据库迁移
RUN pnpm drizzle-kit generate
RUN pnpm drizzle-kit migrate
# 全局安装dotenvx
RUN pnpm i dotenvx -g
CMD ["dotenvx", "run", "--", "node", ".output/server/index.mjs"]
