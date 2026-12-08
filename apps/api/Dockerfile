FROM node:24-alpine AS build
RUN npm install -g pnpm@12.6.0
WORKDIR /repo
COPY . .
RUN pnpm install --frozen-lockfile --filter @cz/api...
RUN pnpm turbo run build --filter=@cz/api
RUN pnpm --filter @cz/api deploy --prod /out

FROM node:24-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /out .
USER node
EXPOSE 4100
CMD ["node", "dist/main.js"]
