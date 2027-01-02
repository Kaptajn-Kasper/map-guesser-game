# How the Map Guesser Game is built and hosted

## At a glance

The Map Guesser Game shows a map with only roads and water, and players pick which Danish city it is from four options. It is a website that runs entirely in the browser: there are no user accounts, no database and no game server.

```mermaid
flowchart TB
    browser["<b>Browser</b><br/>Runs the whole game (Angular and MapLibre)<br/>Keeps settings and high scores on the device"]
    maptiler["<b>MapTiler</b><br/>Map data, built on OpenStreetMap"]
    fonts["<b>Google Fonts</b><br/>The font used in the game"]
    subgraph server["One Hetzner server with Docker"]
        caddy["<b>Caddy</b><br/>Handles HTTPS and sends each address to the right copy"]
        dev["<b>dev</b><br/>For trying out a change<br/>Password required"]
        preprod["<b>preprod</b><br/>Last stop before prod<br/>Password required"]
        prod["<b>prod</b><br/>The real game<br/>Open to everyone"]
    end
    github["<b>GitHub</b><br/>Tests every change, builds the game and releases it"]

    browser -->|asks for map data| maptiler
    browser -->|asks for the font| fonts
    browser -->|asks for the game's files| caddy
    caddy --> dev & preprod & prod
    github -->|new versions| server
```

The browser loads the game from the server, then fetches map data directly from MapTiler and draws it with MapLibre, a map library. The font comes from Google Fonts. Both services can therefore see a player's IP address.

## Inside the app

The game is one Angular app with three screens. The screens hold almost no logic; `GameService` decides which city comes next, checks the answers and keeps score.

```mermaid
flowchart TB
    app["<b>App</b><br/>Shows the current screen"]
    start["<b>Start screen</b><br/>Difficulty, rounds, language"]
    play["<b>Play screen</b><br/>Four choices and progress"]
    results["<b>Results screen</b><br/>Score, verdict, missed cities"]
    map["<b>Map component</b><br/>Drawn with MapLibre"]
    subgraph services["Services and data"]
        game["<b>GameService</b><br/>The rules and the current game"]
        settings["<b>SettingsService</b><br/>Difficulty and rounds"]
        scores["<b>HighScoreService</b><br/>Best score per type of game"]
        language["<b>LanguageService</b><br/>Danish or English"]
        cities["<b>City list</b><br/>Danish cities by population"]
        storage["<b>StorageService</b><br/>Saves to the browser"]
    end

    app --> start & play & results
    play --> map
    start & play & results --> services
```

Difficulty means city size, not map detail: easy has the biggest cities and hard the smallest. All four options come from the same difficulty. The map is bigger on a bigger screen, but always shows the same area of land in the same detail, so the game is equally hard everywhere. Settings, language and high scores are saved in the player's browser, so they don't follow the player to another device.

## Hosting

Everything we host runs on one Hetzner server with Docker. It hosts three separate copies of the game, each in its own container (a packaged copy of the app, isolated from the rest of the server):

| Copy | Address | Who can open it | Used for |
|---|---|---|---|
| prod | [map-guesser.kaptajnkasper.net](https://map-guesser.kaptajnkasper.net) | Everyone | The real game |
| preprod | [map-guesser-preprod.kaptajnkasper.net](https://map-guesser-preprod.kaptajnkasper.net) | Password required | Last stop before prod |
| dev | [map-guesser-dev.kaptajnkasper.net](https://map-guesser-dev.kaptajnkasper.net) | Password required | Trying out a change |

- **Caddy** is the only part open to the public. It handles HTTPS and sends each address to the right container.
- **Each container** runs nginx, which serves the game's files. Its disk is read-only apart from temporary files, and it runs without admin rights.
- **The MapTiler key** is the ID that lets the game use MapTiler. It is set on the server for each copy and read when the container starts, so all three can run the same build. Browsers can see the key, so it should be restricted to the game's addresses in MapTiler.

## From code change to production

Merging a pull request releases it to prod, with no manual approval step. The automatic checks before the merge are the gate.

1. **Pull request:** GitHub Actions runs the unit tests, builds the container, and plays the game in a real browser against that container, using a fake map service.
2. **Merge to `main`:** GitHub builds the container again from the merged code and stores it. All three copies use that one build.
3. **dev, then preprod, then prod:** a small GitHub agent on the server downloads the build and starts it in each copy in turn.
4. **Health check:** each step waits until the new container serves its start page. If it doesn't, the previous version is restored and the release stops there. Copies that were already updated keep the new version.
5. **Live check:** after each release and once a day, GitHub checks prod from the outside: the page, the MapTiler key and the map data. It reports problems but does not undo the release.

To try a change without releasing it, run the `pipeline` workflow by hand on its branch. That deploys to dev only.

Changes to the server setup, in the `infrastructure` repository, take another route. Once they are merged and checked, the server applies them by itself within minutes. Changes to a container's own settings take effect at the game's next release.

## Where to find things

In this repository:

| Looking for | Path |
|---|---|
| Screens | [`src/app/screens/`](../src/app/screens) |
| Rules, settings, high scores | [`src/app/services/`](../src/app/services) |
| Map and its style | [`src/app/components/map/`](../src/app/components/map), [`src/assets/styles/easy.json`](../src/assets/styles/easy.json) |
| City list | [`src/assets/data/cities.dk.json`](../src/assets/data/cities.dk.json) |
| Difficulty limits | [`src/app/data/cities.ts`](../src/app/data/cities.ts) |
| Danish and English texts | [`src/assets/i18n/`](../src/assets/i18n) |
| Browser tests | [`e2e/`](../e2e) |
| Container and web server | [`Dockerfile`](../Dockerfile), [`docker/`](../docker), [`nginx/`](../nginx) |
| Checks before a merge, live check | [`.github/workflows/`](../.github/workflows) |

In [infrastructure](https://github.com/Kaptajn-Kasper/infrastructure):

| Looking for | Path |
|---|---|
| Addresses and container limits | `apps/map-guesser-game/` |
| Caddy | `caddy/` |
| Release pipeline | `.github/workflows/app-pipeline.yml` |

A third repository, [brand-identity](https://github.com/Kaptajn-Kasper/brand-identity), holds the logos, colours and font as a package meant for all apps. The game doesn't use it yet: it has its own icon and its own copy of the colours, and loads the font from Google Fonts.
