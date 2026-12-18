# 집 서버(192.168.0.30) 배포 이미지. ops/home-deploy.sh 가 빌드한다.
# .env.production 은 레포에 없다 — 배포 스크립트가 서버의 ~/pawpong/env/web.{prod,dev}.env 를 복사해 넣는다
FROM node:26.15.0-bookworm-slim
WORKDIR /app
# ponytail: packageManager 와 버전이 달라도 pnpm 이 package.json 의 버전으로 바꿔 실행한다
RUN npm install --global pnpm@10.34.9
COPY package.json pnpm-lock.yaml ./
COPY patches ./patches
RUN HUSKY=0 pnpm install --frozen-lockfile
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN pnpm build && chown -R node:node /app/.next
ENV NODE_ENV=production
USER node
EXPOSE 3000
CMD ["node", "node_modules/next/dist/bin/next", "start", "--hostname", "0.0.0.0", "--port", "3000"]
