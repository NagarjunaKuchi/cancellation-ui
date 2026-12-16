# Helm chart - cancellation-ui

```
helm upgrade --install cancellation-ui helm/cancellation-ui -n cancellation -f my-values.yaml
```

Set `config.keycloakPublicUrl`, `config.apiUpstream` (in-cluster URL of the cancellation-service) and `ingress.host`. The browser only talks to this host: nginx proxies `/api` to the service, so the service needs no ingress of its own.

The image is rendered at start from environment variables, so one image serves every environment. The chart mounts emptyDirs on `/tmp` and `/etc/nginx/conf.d` so the root filesystem can stay read-only.

Validated: `helm lint`, `helm template`, and the image started with `--read-only`, user 101 and all capabilities dropped (`/config.json` and `/` answered). Not validated: install on a cluster.
