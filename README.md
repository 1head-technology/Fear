# Fear

Mobile-first money management frontend built with Vue 3, Vite, TypeScript, and Pinia. It connects to the Prostamol backend.

## Requirements

- Node.js 20.19+ or 22.12+
- Prostamol running on `http://localhost:8080` for local API access

## Development

```sh
npm ci
npm run dev
```

Vite runs at `http://localhost:3000` and proxies `/api/v1` to Prostamol. Configure another API endpoint with `VITE_API_BASE_URL`; see `.env.example`.

## Progressive web app

Fear is installable through the browser's native install controls when served over HTTPS (or on localhost). It caches only its application shell and static assets so the interface can open after a previous visit without a connection. Financial data, authentication, and all writes remain online-only and are never cached or queued by the service worker.

Useful commands:

```sh
npm run lint
npm run type-check
npm test
npm run build
npm run preview
```

To test from another device on your network:

```sh
npm run dev -- --host 0.0.0.0
```

## Production

The production image uses Nginx, serves HTTPS, and proxies `/api/v1` to Prostamol on the host.

```sh
docker compose -f docker-compose.production.yml up --build
```

Set `FEAR_TLS_DIR`, `FEAR_CERT_NAME`, `FEAR_HTTP_PORT`, and `FEAR_HTTPS_PORT` in `.env` when the defaults do not match the server. Certificates are read from the Certbot directory and are not included in the image. The server needs Docker, valid TLS certificates, and Prostamol available on port 8080.

The GitHub Actions deployment workflow is at `.github/workflows/deploy.yml`. It requires `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_KEY`, `DEPLOY_KNOWN_HOSTS`, and `DEPLOY_PATH` repository secrets.

## Documentation

- [Theme contract](docs/themes.md)
- [Rebuild plan](docs/rebuild-plan.md)
- [Service blueprint](docs/service-blueprint.md)
