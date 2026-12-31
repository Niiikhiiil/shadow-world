import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createServer } from "vite";
const server = await createServer({ server: { host: "127.0.0.1", port: 0 } });
let browser;
try {
  await server.listen();
  browser = await chromium.launch({
    channel: "msedge",
    args: ["--enable-unsafe-swiftshader"],
  });
  const ctx = await browser.newContext({
    viewport: { width: 1100, height: 740 },
  });
  ctx.on("page", (p) => p.on("pageerror", (e) => console.log(e.message)));
  const a = await ctx.newPage(),
    url = server.resolvedUrls.local[0];
  a.setDefaultTimeout(12000);
  await a.goto(url);
  await a.locator(".actions button").first().waitFor();
  await a.setViewportSize({ width: 390, height: 844 });
  assert.ok(
    await a.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await a.setViewportSize({ width: 1100, height: 740 });
  await a.locator(".actions button").nth(1).click();
  await a.mouse.move(380, 300);
  await a.mouse.down();
  await a.mouse.move(520, 310);
  await a.mouse.up();

  async function choose(name) {
    await a.getByRole("button", { name: "Tools", exact: true }).click();
    await a
      .locator(".toolMenu")
      .getByRole("button", { name, exact: true })
      .click();
  }
  async function snapshot(page) {
    return page.evaluate(
      () =>
        new Promise((resolve) => {
          const ch = new BroadcastChannel("shadow-world-sync");
          ch.onmessage = ({ data }) => {
            if (data.value?.map) {
              ch.close();
              resolve(data.value.map);
            }
          };
          ch.postMessage({ kind: "hello" });
        }),
    );
  }
  await a.setViewportSize({ width: 390, height: 844 });
  await choose("Star");
  await a.locator('[title="Style and grid"]').click();
  await a.locator('[title="Rose"]').click();
  await a.getByText("3 m", { exact: true }).click();
  await a.getByText("Done").click();
  await a.mouse.move(195, 410);
  await a.mouse.down();
  await a.mouse.move(295, 410);
  await a.mouse.up();
  const star = (await snapshot(a)).walls.slice(-10);
  assert.ok(star.every((w) => w.color === "#ff538f" && w.height === 3));
  await a.locator("[title=Undo]").click();
  assert.equal((await snapshot(a)).walls.length, 8);
  await a.locator("[title=Redo]").click();
  assert.equal((await snapshot(a)).walls.length, 18);
  await choose("Move");
  await a.mouse.move(295, 410);
  await a.mouse.down();
  await a.mouse.move(250, 410);
  await a.mouse.up();
  assert.ok((await snapshot(a)).walls.at(-1).end.x < star.at(-1).end.x);
  await choose("Halo");
  await a.mouse.click(200, 320);
  assert.equal((await snapshot(a)).decor[0].kind, "Halo");
  await a.setViewportSize({ width: 1100, height: 740 });
  const b = await ctx.newPage();
  b.setDefaultTimeout(10000);
  await b.goto(url + "#Split");
  await b.waitForFunction(
    () => document.querySelectorAll("canvas").length === 2,
  );
  await b.waitForTimeout(1700);
  await b.keyboard.down("w");
  await b.waitForTimeout(700);
  await b.keyboard.up("w");
  await a.locator("[title=Ping]").click();
  await a.mouse.click(520, 380);
  await b.waitForTimeout(200);
  const states = [];
  for (const page of [a, b])
    states.push(
      await page.evaluate(async () => {
        const w = await import(
          performance
            .getEntriesByType("resource")
            .find((r) => r.name.includes("/src/state/world.ts")).name
        );
        return { pose: w.pose, pings: w.pulses.length };
      }),
    );
  assert.deepEqual(states[0].pose, states[1].pose);
  assert.ok(states[0].pose.z < 8);
  assert.ok(states.every((s) => s.pings === 1));
} finally {
  await Promise.all([browser?.close(), server.close()]);
}
