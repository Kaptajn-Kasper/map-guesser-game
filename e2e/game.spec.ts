import { expect, Page, Route, test as base } from '@playwright/test';

/**
 * Plays the game the way a user does: only visible text and roles, no knowledge
 * of components or services, so refactoring the code should not require changes here.
 *
 * - Math.random() is always almost 0, so cities come in order of population. It must not
 *   repeat a value: MapLibre uses it for message ids and loses tiles when they collide.
 * - Nothing leaves the machine: MapTiler is faked and every other host is blocked.
 */
interface MapRequests {
  keys: (string | null)[];
  tiles: string[];
}

/** A vector tile with water in its left half and trunk roads across it. */
const TILE = Buffer.from(
  'GiAKBXdhdGVyEhIYAyIOCQAAGoAgAACAQP8fAA8ogCB4Ahp2Cg50cmFuc3BvcnRhdGlvbhJPEgIAABgCIkcJAIAECoBAAAn/P4AICoBAAAn/P4AICoBAAAn/P4AICoBAAAn/P4AICoBAAAn/P4AICoBAAAn/P4AICoBAAAn/P4AICoBAABoFY2xhc3MiBwoFdHJ1bmsogCB4Ag==',
  'base64'
);

const test = base.extend<{ mapRequests: MapRequests }>({
  mapRequests: [
    async ({ page, baseURL }, use) => {
      const requests: MapRequests = { keys: [], tiles: [] };
      const errors: Error[] = [];
      page.on('pageerror', (e) => errors.push(e));

      await page.addInitScript(() => {
        let calls = 0;
        Math.random = () => ++calls * 1e-9;
      });
      await page.route(
        (url) => url.origin !== new URL(baseURL!).origin && url.protocol.startsWith('http'),
        (route) => route.abort()
      );
      await page.route('**/config.js', (route) =>
        route.fulfill({
          contentType: 'text/javascript',
          body: 'window.__APP_CONFIG__ = { mapTilerKey: "e2e-key" };',
        })
      );
      await page.route('https://api.maptiler.com/**', (route) => {
        const url = new URL(route.request().url());
        const headers = { 'access-control-allow-origin': '*' };
        if (url.pathname.endsWith('tiles.json')) {
          requests.keys.push(url.searchParams.get('key'));
          return route.fulfill({
            headers,
            json: { tiles: ['https://api.maptiler.com/tile/{z}/{x}/{y}'], minzoom: 0, maxzoom: 14 },
          });
        }
        requests.tiles.push(url.pathname);
        return route.fulfill({ headers, body: TILE });
      });

      await page.goto('/');
      await use(requests);
      expect(errors, 'uncaught errors in the page').toEqual([]);
    },
    { auto: true },
  ],
});

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

/** The map tile containing a position (standard web mercator tile numbering). */
function tileAt(lat: number, lon: number, z: number): string {
  const rad = (lat * Math.PI) / 180;
  const x = Math.floor(((lon + 180) / 360) * 2 ** z);
  const y = Math.floor(((1 - Math.asinh(Math.tan(rad)) / Math.PI) / 2) * 2 ** z);
  return `/tile/${z}/${x}/${y}`;
}

/** The map on screen. There can be another one out of sight, loading the next city. */
const visibleMap = (page: Page) => page.locator('canvas.maplibregl-canvas').filter({ visible: true });

/** How many pixels in the middle of the map, well inside its round frame, have (almost) this colour. */
async function mapPixels(page: Page, [r, g, b]: number[]): Promise<number> {
  const box = (await visibleMap(page).boundingBox())!;
  const clip = { x: box.x + box.width / 4, y: box.y + box.height / 4, width: box.width / 2, height: box.height / 2 };
  const png = (await page.screenshot({ clip })).toString('base64');
  return page.evaluate(
    async ({ png, r, g, b }) => {
      const image = new Image();
      image.src = `data:image/png;base64,${png}`;
      await image.decode();
      const context = new OffscreenCanvas(image.width, image.height).getContext('2d')!;
      context.drawImage(image, 0, 0);
      const { data } = context.getImageData(0, 0, image.width, image.height);
      let count = 0;
      for (let i = 0; i < data.length; i += 4) {
        if (Math.hypot(data[i] - r, data[i + 1] - g, data[i + 2] - b) < 30) count++;
      }
      return count;
    },
    { png, r, g, b }
  );
}

test('plays a full game and remembers the high score', async ({ page }) => {
  await page.getByRole('button', { name: /^10 runder/ }).click(); // 10 → 15
  await page.getByRole('button', { name: /^15 runder/ }).click(); // 15 → 5
  await button(page, 'Kom så!').click();

  // Four right answers, then a wrong one
  for (const [i, city] of ['København', 'Aarhus', 'Odense', 'Aalborg'].entries()) {
    await expect(page.getByText(`Runde ${i + 1} af 5`)).toBeVisible();
    await expect(page.getByText('Hvilken by er det?')).toBeVisible();
    await button(page, city).click();
    await expect(page.getByText('Helt rigtigt!')).toBeVisible();
    await expect(page.getByText(`Det er ${city}!`)).toBeVisible();
    await expect(page.getByLabel(`Stime: ${i + 1}`)).toBeVisible();
    await expect(button(page, city)).toBeDisabled();
    if (i === 0) await page.keyboard.press('Enter');
    else await button(page, 'Næste by →').click();
  }
  await expect(page.getByText('Runde 5 af 5')).toBeVisible();
  await button(page, 'Aarhus').click();
  await expect(page.getByText('Ups!')).toBeVisible();
  await expect(page.getByText('Det er Esbjerg!')).toBeVisible();
  await expect(page.getByLabel('Stime: 0')).toBeVisible();
  await button(page, 'Se resultat →').click();

  await expect(page.getByText('Ny rekord!')).toBeVisible();
  await expect(page.getByText('4/5')).toBeVisible();
  await expect(page.getByText('80%')).toBeVisible();
  await expect(page.getByText('Næsten en lokal.')).toBeVisible();
  await expect(page.getByText('Esbjerg')).toBeVisible();

  // A worse second game, ended early, leaves the high score alone
  await button(page, 'Igen!').click();
  await button(page, 'København').click();
  await button(page, 'Afslut spil').click();
  await expect(page.getByText('1/1')).toBeVisible();
  await expect(page.getByText('Rekord: 4')).toBeVisible();
  await expect(page.getByText('Tid til en roadtrip.')).toBeVisible(); // 1 of 5, not "flawless"
  await button(page, 'Hovedmenu').click();
  await expect(button(page, 'Kom så!')).toBeVisible();
});

test('Enter goes to the next city, but not past the answer or a focused button', async ({ page }) => {
  await button(page, 'Kom så!').click();
  await button(page, 'København').focus();
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter'); // Still held: a repeated key press
  await page.keyboard.up('Enter');
  await expect(page.getByText('Det er København!')).toBeVisible();
  await expect(page.getByText('Runde 1 af 10')).toBeVisible();

  await page.keyboard.press('Enter');
  await expect(page.getByText('Runde 2 af 10')).toBeVisible();

  await button(page, 'Aarhus').click();
  await button(page, 'Afslut spil').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText('2/2')).toBeVisible();
});

test('remembers language, difficulty and round count', async ({ page }) => {
  await page.getByRole('button', { name: /^Sprog: dansk/ }).click();
  await button(page, 'Hard').click();
  await page.getByRole('button', { name: /^10 rounds/ }).click();
  await page.reload();

  await expect(button(page, "Let's go!")).toBeVisible();
  await expect(button(page, 'Hard')).toHaveAttribute('aria-pressed', 'true');
  // Hard has only 14 cities, so 15 rounds become 14
  await expect(page.getByRole('button', { name: /^14 rounds/ })).toBeVisible();
  await button(page, 'Easy').click();
  await expect(page.getByRole('button', { name: /^15 rounds/ })).toBeVisible();
});

test('shows a map of the city in question', async ({ page, mapRequests }) => {
  await button(page, 'Kom så!').click();
  await expect(visibleMap(page)).toHaveCount(1);
  await expect.poll(() => mapRequests.tiles).toContain(tileAt(55.6761, 12.5683, 11)); // København
  await expect.poll(() => mapPixels(page, [12, 84, 96]), 'water').toBeGreaterThan(1000);
  await expect.poll(() => mapPixels(page, [67, 43, 84]), 'roads').toBeGreaterThan(100);
  for (const name of ['MapTiler', '© MapTiler', '© OpenStreetMap contributors']) {
    await expect(page.getByRole('link', { name, exact: true })).toBeVisible(); // Required credits
  }
  expect(new Set(mapRequests.keys)).toEqual(new Set(['e2e-key']));

  // The next city is loaded in advance, but not shown
  await expect.poll(() => mapRequests.tiles).toContain(tileAt(56.1629, 10.2039, 11)); // Aarhus
  await expect(visibleMap(page)).toHaveCount(1);
  await button(page, 'København').click();
  await button(page, 'Næste by →').click();
  await expect(visibleMap(page)).toHaveCount(1);
  await expect.poll(() => mapPixels(page, [67, 43, 84]), 'roads').toBeGreaterThan(100);

  // Straight there: a flight zooms out on the way and gives away where the city is
  await page.waitForTimeout(1500);
  expect(mapRequests.tiles.filter((t) => t.startsWith('/tile/') && !t.startsWith('/tile/11/'))).toEqual([]);
});

test('offers a retry when the map cannot be loaded', async ({ page, mapRequests }) => {
  const offline = (route: Route) => route.abort();
  await page.route('https://api.maptiler.com/**', offline);
  await button(page, 'Kom så!').click();
  await expect(page.getByText('Kortet kunne ikke indlæses.')).toBeVisible();

  await page.unroute('https://api.maptiler.com/**', offline);
  await button(page, 'Prøv igen').click();
  await expect(page.getByText('Kortet kunne ikke indlæses.')).toBeHidden();
  await expect.poll(() => mapRequests.tiles).toContain(tileAt(55.6761, 12.5683, 11)); // København
});

for (const [name, width, height] of [
  ['a small phone', 360, 640],
  ['a phone in landscape', 844, 390],
  ['a computer', 1440, 900],
] as const) {
  test(`fits on ${name} without scrolling`, async ({ page, mapRequests }) => {
    await page.setViewportSize({ width, height });
    const wholeScreenFits = async () =>
      expect
        .poll(() =>
          page.evaluate(() => {
            const { scrollWidth, scrollHeight } = document.documentElement;
            return scrollWidth <= innerWidth && scrollHeight <= innerHeight;
          })
        )
        .toBe(true);
    const focusIsKept = () =>
      expect.poll(() => page.evaluate(() => document.activeElement !== document.body)).toBe(true);

    await expect(button(page, 'Kom så!')).toBeInViewport({ ratio: 0.99 });
    await wholeScreenFits();
    await page.getByRole('button', { name: /^10 runder/ }).click(); // 10 → 15
    await page.getByRole('button', { name: /^15 runder/ }).click(); // 15 → 5
    await button(page, 'Kom så!').click();

    for (let round = 1; round <= 5; round++) {
      await expect(page.getByText(`Runde ${round} af 5`)).toBeVisible();
      await expect(visibleMap(page)).toBeInViewport({ ratio: 0.99 });
      await focusIsKept();
      const answers = page.getByRole('group').getByRole('button');
      await expect(answers).toHaveCount(4);
      for (const answer of await answers.all()) await expect(answer).toBeInViewport({ ratio: 0.99 });
      for (const credit of ['MapTiler', '© MapTiler', '© OpenStreetMap contributors']) {
        await expect(page.getByRole('link', { name: credit, exact: true })).toBeInViewport({ ratio: 0.99 });
      }
      await wholeScreenFits();

      // The focus is among the answers, so their numbers work
      await page.keyboard.press(String(((round - 1) % 4) + 1));
      await expect(page.getByRole('heading', { name: /^Det er / })).toBeVisible();
      await focusIsKept();
      const next = page.getByRole('button', { name: /^(Næste by|Se resultat)/ });
      await expect(next).toBeInViewport({ ratio: 0.99 });
      await wholeScreenFits();
      await next.click();
    }

    await expect(button(page, 'Igen!')).toBeInViewport({ ratio: 0.99 });
    await expect(button(page, 'Hovedmenu')).toBeInViewport({ ratio: 0.99 });
    await focusIsKept();
    // Bigger maps show the same land in the same detail, so the game is equally hard
    expect(mapRequests.tiles.filter((t) => t.startsWith('/tile/') && !t.startsWith('/tile/11/'))).toEqual([]);

    await button(page, 'Hovedmenu').click();
    await expect(button(page, 'Kom så!')).toBeVisible();
    await focusIsKept();
  });
}

test('numbers only answer while the answers have the focus', async ({ page }) => {
  await button(page, 'Kom så!').click();
  await button(page, 'Afslut spil').focus();
  await page.keyboard.press('1');
  await expect(page.getByText('Hvilken by er det?')).toBeVisible();

  await button(page, 'København').focus();
  await page.keyboard.press('1');
  await expect(page.getByText('Det er København!')).toBeVisible();
  await expect(page.getByText('Runde 1 af 10')).toBeVisible();
});
