# syntax=docker/dockerfile:1
FROM node:22-alpine AS build
WORKDIR /src
COPY package*.json ./
RUN npm ci
COPY . .
RUN npx ng build --configuration production \
 && chmod -R a+rX dist   # files copied from the checkout keep its permissions; the unprivileged nginx user must be able to read them

FROM nginxinc/nginx-unprivileged:stable-alpine
# --chmod: the file must be readable by the unprivileged nginx user whatever the permissions of the checkout (a 600 file on a Linux host broke startup)
COPY --chmod=0644 nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /src/dist/app/browser /usr/share/nginx/html
# Runtime settings (override with -e). Defaults are placeholders, not working endpoints.
ENV KEYCLOAK_PUBLIC_URL=https://keycloak.example.org KEYCLOAK_REALM=nira KEYCLOAK_CLIENT_ID=cancellation-ui \
    SUPERSET_PUBLIC_URL=https://superset.example.org REPORTS_ENABLED=false REPORT_DASHBOARDS=[] \
    API_UPSTREAM=http://cancellation-service:8080
EXPOSE 8080
