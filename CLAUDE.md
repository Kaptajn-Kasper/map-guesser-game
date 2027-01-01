# Map Guesser Game

Angular-based map guessing game. Built and deployed by the shared pipeline in the
[infrastructure](https://github.com/Kaptajn-Kasper/infrastructure) repo.

## Repository structure

- `docs/architecture.md` — how the app is built and hosted, for outsiders; update it when a change makes it wrong
- `src/` — Angular application source
- `src/app/app-config.ts` — runtime config, read from `window.__APP_CONFIG__` (loaded via `/config.js`)
- `public/config.example.js` — template for local `public/config.js` (gitignored)
- `@kaptajn-kasper/brand` (npm package) — font, logo, icons and colours, from the [brand-identity](https://github.com/Kaptajn-Kasper/brand-identity) repo; `angular.json` copies the files. Upgrade it by hand: `npm install <newer release URL>`
- `e2e/` — Playwright regression tests; play the game through the UI with a faked MapTiler
- `Dockerfile` — multi-stage build: Node build, then `nginx-unprivileged` serving on port 8080
- `docker/40-runtime-config.sh` — writes `/tmp/config.js` from `MAPTILER_KEY` at container start
- `nginx/production.nginx.conf` — nginx config for the production image
- `Dockerfile.dev`, `docker-compose.dev.yml` — local development with live reload
- `.github/workflows/ci.yml` — PR checks; the gate before an automatic prod deploy
- `.github/workflows/pipeline.yml` — calls the infrastructure repo's reusable pipeline
- `.github/workflows/live-check.yml` — checks prod and its MapTiler key after each deploy and daily; reports only

## Deployment

Do not deploy manually. The pipeline does it:

- Push to `main` builds `ghcr.io/kaptajn-kasper/map-guesser-game`, deploys dev, then
  preprod, then prod. There is no manual approval: **merging a PR ships it to prod.**
- Every PR must pass `.github/workflows/ci.yml` (unit tests, image build, container
  smoke test, end-to-end tests) before merging.
- Each deploy waits for the container's health check. If it fails, the previous image
  is restored and the later environments are not deployed.
- Run the `pipeline` workflow manually from another branch to deploy that branch to dev.

The compose file, hostnames and server-side config live in the infrastructure repo
(`apps/map-guesser-game/`).

## Tests

- `npm test` — unit tests for game rules (`src/**/*.spec.ts`)
- `npm run e2e` — end-to-end tests against the dev server, or against `BASE_URL` if set.
  They use only visible text and roles: a refactor should pass them unchanged.

## URLs

| Environment | URL |
|-------------|-----|
| Prod | `https://map-guesser.kaptajnkasper.net` |
| Preprod | `https://map-guesser-preprod.kaptajnkasper.net` (basic auth) |
| Dev | `https://map-guesser-dev.kaptajnkasper.net` (basic auth) |

## Runtime config

Set per environment on the server in `/etc/apps/map-guesser-game/<env>.env`:

- `MAPTILER_KEY` — MapTiler API key (public in the browser; restrict it by referrer in MapTiler)

## Container constraints

The image runs with a read-only rootfs, no capabilities and a non-root user. It
must listen on 8080 and may only write to `/tmp`.
