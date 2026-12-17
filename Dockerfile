# syntax=docker/dockerfile:1
FROM node:22-alpine AS build
WORKDIR /src
COPY package*.json ./
RUN npm ci
COPY . .
# A checkout with Windows line endings breaks nginx ("location = /config.json\r" never matches): normalise the template here, whatever the checkout did.
RUN sed -i 's/\r$//' nginx.conf.template && chmod 0644 nginx.conf.template
RUN npx ng build --configuration production \
 && chmod -R a+rX dist   # files copied from the checkout keep its permissions; the unprivileged nginx user must be able to read them

FROM nginxinc/nginx-unprivileged:stable-alpine
# The template is made world-readable in the build stage. Do not use COPY --chmod here: it also applies to the new templates folder and makes it untraversable (nginx then ignores the template).
COPY --from=build /src/nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /src/dist/app/browser /usr/share/nginx/html
# Runtime settings (override with -e). Defaults are placeholders, not working endpoints.
ENV KEYCLOAK_PUBLIC_URL=https://keycloak.example.org KEYCLOAK_REALM=nira KEYCLOAK_CLIENT_ID=cancellation-ui \
    SUPERSET_PUBLIC_URL=https://superset.example.org REPORTS_ENABLED=false REPORT_DASHBOARDS=[] \
    API_UPSTREAM=http://cancellation-service:8080
EXPOSE 8080
