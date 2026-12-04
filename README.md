# NIRA Cancellation UI

Angular 22 (standalone components, signals, zoneless) front end for the Cancellation Service.

* Screens are generated from the service's workflow definition: the actions offered on a case, and the fields each action asks for, come from the API. A new action or review level in the workflow needs no UI change.
* Sign-in: Keycloak, authorization-code flow with PKCE; tokens are held in memory only.
* Reports: Apache Superset dashboards embedded with guest tokens issued by the service (`/api/v1/reports/guest-token`).
* Accessibility: semantic tables and forms, labelled controls, skip link, focus styles, live regions for status and errors. **No formal accessibility audit has been done.**

## Run

```bash
npm ci
npm start            # http://localhost:4200, expects /config.json and a reachable API (proxy /api to the service)
npm test
npm run build
```

`public/config.json` is read at start-up (`apiBase`, Keycloak `url`/`realm`/`clientId`, optional `reports`). Replace it per environment; no rebuild needed. `nginx.conf` carries a Content-Security-Policy that must be edited with the real Keycloak and Superset origins.

## Status

Builds and unit tests pass. Not yet exercised against a running Keycloak, service or Superset; the Docker image is untested (no Docker daemon was available).
