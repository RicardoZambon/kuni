# Step 1 builds the page and the server. Step 2 keeps only their files and Node.
# Step 2 runs no command, so one machine can build the image for every processor.
FROM --platform=$BUILDPLATFORM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build && echo '{"type":"module"}' > dist-server/package.json && mkdir /empty

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production KUNI_DATA=/data KUNI_PORT=8080
COPY --from=build /app/dist/index.html dist/index.html
COPY --from=build /app/dist-server/main.js /app/dist-server/package.json ./
COPY --from=build --chown=node:node /empty /data
USER node
VOLUME /data
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s CMD wget -qO /dev/null http://127.0.0.1:8080/health || exit 1
CMD ["node", "main.js"]
