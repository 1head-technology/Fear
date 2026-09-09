FROM node:22-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM nginx:stable-alpine AS production

COPY --from=build /app/dist /usr/share/nginx/html
COPY docker/nginx.conf /etc/nginx/templates/default.conf.template

ENV FEAR_HTTPS_PORT=443
ENV FEAR_CERT_NAME=migi.ryukyu
ENV NGINX_ENVSUBST_FILTER=^FEAR_(HTTPS_PORT|CERT_NAME)$

EXPOSE 80 443

CMD ["nginx", "-g", "daemon off;"]
