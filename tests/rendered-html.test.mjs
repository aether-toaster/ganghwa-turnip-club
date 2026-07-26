import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import test from "node:test";

test("contains Korean production metadata, content, and security headers", async () => {
  const [layout, turnipApp, worker] = await Promise.all([
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/TurnipApp.tsx", import.meta.url), "utf8"),
    readFile(new URL("../worker/index.ts", import.meta.url), "utf8"),
  ]);

  assert.match(layout, /<html lang="ko">/);
  assert.match(layout, /const title = "강화순무클럽"/);
  assert.match(layout, /강화도 곳곳에서 먼저 온 사람의 마음을 만나고/);
  assert.match(layout, /\/og\.png/);
  assert.match(layout, /\/favicon\.ico/);
  assert.match(layout, /\/icon\.png/);
  assert.match(layout, /\/apple-touch-icon\.png/);
  assert.match(layout, /\/apple-touch-icon-precomposed\.png/);
  assert.match(turnipApp, /순무밭 둘러보기/);
  assert.doesNotMatch(turnipApp, /codex-preview|SkeletonPreview|Building your site/i);
  assert.match(worker, /"X-Content-Type-Options", "nosniff"/);
  assert.match(worker, /"X-Frame-Options", "DENY"/);
  assert.match(worker, /Content-Security-Policy/);
});

test("uses shared storage and production location paths", async () => {
  const [app, data, hosting] = await Promise.all([
    readFile(new URL("../public/app.js", import.meta.url), "utf8"),
    readFile(new URL("../public/data.js", import.meta.url), "utf8"),
    readFile(new URL("../.openai/hosting.json", import.meta.url), "utf8"),
  ]);

  assert.doesNotMatch(app, /localStorage|SIM_LOCATIONS|SHOW_TEST_TOOLS/);
  assert.match(app, /fetch\('\/api\/entries'/);
  assert.doesNotMatch(app, /api\/reports|신고/);
  assert.doesNotMatch(data, /임시 값|REPORT_ENDPOINT|SIM_LOCATIONS/);
  const hostingConfig = JSON.parse(hosting);
  assert.equal(hostingConfig.d1, "DB");
  assert.equal(hostingConfig.r2, null);
  assert.match(hostingConfig.project_id, /^appgprj_/);
});

test("ships non-empty square app icon assets", async () => {
  const iconFiles = [
    "../public/favicon.ico",
    "../public/icon.png",
    "../public/apple-touch-icon.png",
    "../public/apple-touch-icon-precomposed.png",
  ];
  const iconStats = await Promise.all(
    iconFiles.map((path) => stat(new URL(path, import.meta.url))),
  );

  for (const iconStat of iconStats) {
    assert.ok(iconStat.isFile());
    assert.ok(iconStat.size > 100);
  }
});

test("does not flash fallback art or draw focus around screen headings", async () => {
  const [app, turnipApp, styles] = await Promise.all([
    readFile(new URL("../public/app.js", import.meta.url), "utf8"),
    readFile(new URL("../app/TurnipApp.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);

  assert.match(app, /art art--\$\{kind\} is-loading/);
  assert.match(app, /classList\.add\('is-ready'\)/);
  assert.match(turnipApp, /class="home__heroImg"/);
  assert.match(turnipApp, /turnip-main%20purple\.png/);
  assert.match(styles, /:where\(button, a, textarea\):focus-visible/);
  assert.match(styles, /:where\(h1, h2\)\[tabindex="-1"\]:focus/);
  assert.match(styles, /\.art\.is-ready \.art__img/);
});

test("accepts and preserves a directly entered place name", async () => {
  const [app, data, route, schema, migration] = await Promise.all([
    readFile(new URL("../public/app.js", import.meta.url), "utf8"),
    readFile(new URL("../public/data.js", import.meta.url), "utf8"),
    readFile(new URL("../app/api/entries/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../db/schema.ts", import.meta.url), "utf8"),
    readFile(
      new URL("../drizzle/0002_youthful_senator_kelly.sql", import.meta.url),
      "utf8",
    ),
  ]);

  assert.match(app, /label\.textContent = '직접 입력하기'/);
  assert.match(app, /title\.textContent = '현재 위치를 확인했어요'/);
  assert.match(app, /knownPlace \? knownPlace\.id : customPlaceId\(name\)/);
  assert.match(app, /placeName: state\.placeName/);
  assert.doesNotMatch(app, /findCandidates|distanceMeters|placeRow/);
  assert.doesNotMatch(data, /lat:|lng:|radius:|ACCURACY_LIMIT/);
  assert.match(route, /place_name AS placeName/);
  assert.match(route, /placeId === customPlaceId\(requestedPlaceName\)/);
  assert.match(schema, /placeName: text\("place_name"\)/);
  assert.match(migration, /ALTER TABLE `entries` ADD `place_name` text/);
});

test("shows real visitor entry times in Korea time without inventing sample times", async () => {
  const [app, turnipApp, layout] = await Promise.all([
    readFile(new URL("../public/app.js", import.meta.url), "utf8"),
    readFile(new URL("../app/TurnipApp.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
  ]);

  assert.match(app, /function formatEntryDate\(entry\)/);
  assert.match(app, /timeZone: 'Asia\/Seoul'/);
  assert.match(app, /minute: '2-digit'/);
  assert.match(app, /\.replace\('AM', '오전'\)/);
  assert.match(app, /\.replace\('PM', '오후'\)/);
  assert.match(app, /if \(!Number\.isFinite\(entry\.createdAt\)\) return formatDate\(entry\.date\)/);
  assert.match(app, /sheetDate'\)\.textContent = formatEntryDate\(entry\)/);
  assert.match(turnipApp, /\/app\.js\?v=plant-haptic-20260726/);
  assert.match(layout, /\/app\.js\?v=plant-haptic-20260726/);
});

test("adds subtle planting feedback only after a successful save", async () => {
  const [app, styles] = await Promise.all([
    readFile(new URL("../public/app.js", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);

  assert.match(app, /function playPlantSuccessFeedback\(\)/);
  assert.match(app, /prefers-reduced-motion: reduce/);
  assert.match(app, /typeof navigator\.vibrate !== 'function'/);
  assert.match(app, /navigator\.vibrate\(40\)/);
  assert.match(
    app,
    /state\.sharedEntries\.push\(entry\);\s+playPlantSuccessFeedback\(\)/,
  );
  assert.match(styles, /animation: plantSettle \.62s/);
  assert.match(styles, /@keyframes plantSettle/);
});
