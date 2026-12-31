# 🇩🇰 Danish City Map Guesser

A minimalist city guessing game built with **Angular** and **MapLibre
GL**.

Identify Danish cities using an abstract, label-free map showing only
roads and water. Pick a difficulty, play a fixed number of rounds and try to
beat your high score.

---

## 🎯 Gameplay

1.  Pick a difficulty and the number of rounds (5, 10 or 15)
2.  A random Danish city from that difficulty's pool is selected
3.  A **highly minimal vector map** is shown (no labels, no landmarks)
4.  Pick the right city from four options
5.  Correct guess → streak increases\
    Wrong guess → streak resets and the correct answer is revealed
6.  The results screen shows your score, best streak and missed cities.
    High scores are kept per difficulty and number of rounds

---

## 🧠 Design Philosophy

- Vector tiles only (no raster maps)
- Roads & water as the sole visual clues
- Strong contrast (black on white)
- Fixed zoom and locked interactions for fairness
- No backend required

---

## 🛠 Tech Stack

- Angular
- MapLibre GL JS
- OpenMapTiles vector data
- TypeScript
- Static JSON city dataset

---

## 📁 Project Structure

    src/
    ├── app/
    │   ├── app.ts                       picks the screen to show
    │   ├── screens/                     start, play and results
    │   ├── app-config.ts                runtime config (MapTiler key)
    │   ├── components/map/              MapLibre wrapper
    │   ├── data/cities.ts               cities per difficulty
    │   ├── models/city.model.ts
    │   └── services/                    game rules, settings, high scores, language
    ├── assets/
    │   ├── data/cities.dk.json
    │   ├── i18n/                        Danish and English texts
    │   └── styles/easy.json             map style
    ├── styles/cut-out.scss              styles shared by the screens
    └── styles.scss                      palette and page basics
    e2e/                                 end-to-end tests

See [docs/architecture.md](docs/architecture.md) for how the parts fit together
and how the game is hosted.

---

## 🗺 Map Rendering

- Vector tiles via MapLibre GL
- One custom style for all difficulties: roads and water
- No labels, POIs, buildings, or landuse
- Locked interaction (no pan, zoom, rotate)
- The credit and logo below the map are required by MapTiler and OpenStreetMap

---

## 📊 City Dataset Format

```json
{
  "name": "Aalborg",
  "population": 119000,
  "lat": 57.0488,
  "lon": 9.9217
}
```

---

## 🚀 Getting Started

### Install dependencies

```bash
npm install
```

### Configure the MapTiler key

```bash
cp public/config.example.js public/config.js   # then add your key
```

See [ENVIRONMENT_SETUP.md](ENVIRONMENT_SETUP.md).

### Run locally

```bash
npm start
```

Open:

    http://localhost:4200

---

### Run the tests

```bash
npm test                          # unit tests
npx playwright install chromium   # once
npm run e2e                       # end-to-end tests
```

---

## 🎮 Difficulty Modes

Difficulty decides which cities are in the pool, by population:

- Easy -- 40,000 and up
- Medium -- 20,000 to 40,000
- Hard -- below 20,000 (only 14 cities, so the longest game is 14 rounds)

---

## 💡 Future Ideas

- Daily challenge mode
- Animated city transitions
- Municipality boundary mode
- Global leaderboard
- Shareable streak links

---

## 🚢 Deployment

Merging to `main` builds the app and deploys it to dev, preprod and prod
automatically. See [CLAUDE.md](CLAUDE.md) and the
[infrastructure repo](https://github.com/Kaptajn-Kasper/infrastructure).
