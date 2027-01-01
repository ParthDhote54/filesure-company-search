import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFileSync, readdirSync, mkdirSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";
import { chromium } from "playwright";

const desktop = { width: 1366, height: 840 };
const examples = {
  twins: "Falconry Healthcare India Private Limited",
  number: "U53131KA2023PTC103014",
  alias: "Everline Foods Pvt Ltd",
  textiles: "Chandika Textiles Private Limited",
  kaveriya: "Kaveriya Chemicals Private Limited"
};

let browser, server, url;
const captureDir = process.env.FILESURE_CAPTURE;
const timing = { interaction: {}, stages: {} };

// Mount only the real build below a project path, as on the intended static host.
before(async () => {
  const files = new Map();
  const types = { ".html": "text/html", ".js": "text/javascript", ".svg": "image/svg+xml",
    ".json": "application/json", ".css": "text/css", ".woff2": "font/woff2", ".ttf": "font/ttf", ".txt": "text/plain" };
  for (const entry of readdirSync("dist", { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const file = join(entry.parentPath, entry.name).replaceAll("\\", "/");
    const name = file.slice("dist/".length);
    if (name === "_headers") continue; // Hosting metadata, not a public response.
    files.set("/FileSure/" + (name === "index.html" ? "" : name), {
      type: types[extname(name)], body: readFileSync(file)
    });
  }
  server = createServer((req, res) => {
    const item = files.get(req.url);
    if (!item) return res.writeHead(404).end();
    res.writeHead(200, { "Content-Type": item.type, "Cache-Control": "no-store" }).end(item.body);
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  url = `http://127.0.0.1:${server.address().port}/FileSure/`;
  browser = await chromium.launch();
  console.log("Chromium", browser.version());
  timing.browser = browser.version();
  timing.asset = readdirSync("dist").find(name => name.startsWith("assets-"));
  if (captureDir) mkdirSync(captureDir, { recursive: true });
});

after(async () => {
  await browser?.close();
  server?.close();
});

async function capture(page, name) {
  if (captureDir) await page.screenshot({ path: join(captureDir, name + ".png"), fullPage: true });
}

async function open(t, options = {}, setup) {
  const page = await browser.newPage({ viewport: desktop, ...options });
  page.setDefaultTimeout(5000);
  const errors = [], requests = [];
  page.on("console", message => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", e => errors.push(e.message));
  page.on("requestfailed", r => errors.push(r.url()));
  page.on("response", r => { if (!r.ok()) errors.push(String(r.status())); });
  page.on("request", r => requests.push(r.url()));
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, [], "Unexpected browser errors or resource failures");
    assert.ok(requests.every(r => r.startsWith(url) && !r.includes("?")), "Unexpected network location");
  });
  if (setup) await setup(page);
  await page.goto(url);
  if (!setup) await page.locator("#examples").waitFor();
  return { page, errors, requests };
}

async function entered(page, value) {
  await page.locator("#query").fill(value);
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}

async function numbers(page) {
  return page.locator(".company .number").allTextContents();
}

test("published assets initialize, live searches stay local and a fresh visit is empty", async t => {
  const { page, requests } = await open(t);
  assert.equal(await page.locator("#sample-text").textContent(), "Sample data · 600 companies");
  assert.equal(await page.locator("#state option").count(), 11);
  assert.equal(await page.locator("#status option").count(), 5);
  assert.equal(requests.filter(url => url.endsWith("companies.json")).length, 1);
  assert.equal(await page.evaluate(async () => {
    await document.fonts.ready;
    return getComputedStyle(document.documentElement).fontFamily.includes('Plus Jakarta Sans') &&
      [...document.fonts].some(face => face.family === 'Plus Jakarta Sans' && face.weight === '800' && face.status === 'loaded');
  }), true, 'The local Plus Jakarta Sans ExtraBold face actually loads');
  assert.equal(requests.filter(url => url.endsWith('plus-jakarta-sans-800.woff2')).length, 1);
  await capture(page, "01-search");
  const before = requests.length;
  await entered(page, "Tessera Orbital Mining Private Limited");
  assert.match(await page.locator("#results").innerText(), /No match in this sample/);
  await page.keyboard.press("Enter");
  assert.equal(page.url(), url);
  assert.equal(requests.length, before);
  assert.equal(await page.evaluate(() => localStorage.length + sessionStorage.length), 0);
  await page.reload();
  await page.locator("#examples").waitFor();
  assert.equal(await page.inputValue("#query"), "");
});

test("three onboarding actions lead to real results, including two Active Karnataka twins", async t => {
  const { page } = await open(t);
  await page.locator(".example").first().click();
  assert.deepEqual(await numbers(page), [examples.number, "U86183KA1989PTC120002"]);
  const text = await page.locator(".company").allInnerTexts();
  assert.ok(text.every(s => s.includes("Karnataka") && s.includes("Active")));
  assert.match(text[0], /20 Feb 2023/);
  assert.match(text[1], /20 Dec 1989/);
  await capture(page, "02-identical-names");
  await page.locator("#clear-query").click();
  await page.locator(".example").nth(1).click();
  assert.deepEqual(await numbers(page), ["U91543WB1991PTC100411"]);
  assert.match(await page.locator(".company").innerText(), /Quillon Agro India Private Limited/);
  assert.equal(await page.locator(".former").textContent(), "Formerly " + examples.alias);
  await page.locator("#clear-query").click();
  await page.locator(".example").last().click();
  assert.deepEqual(await numbers(page), [examples.number]);
  assert.equal(await page.locator(".reason").textContent(), "Exact number");
});

test("literal current and former hits precede weaker rows, including hidden exact matches", async t => {
  const { page } = await open(t);
  await entered(page, examples.kaveriya);
  assert.equal(await page.locator(".company").count(), 4);
  assert.equal(await page.locator(".former").textContent(), "Formerly " + examples.kaveriya);
  await capture(page, "03-former-name");
  await page.locator("summary").click();
  await page.locator("details .company").first().waitFor();
  assert.equal((await numbers(page)).length, 6);
  await page.selectOption("#state", "Gujarat");
  assert.deepEqual(await numbers(page), ["U10886GJ2013PTC147128"]);
  assert.match(await page.locator(".warning").innerText(), /hide 4 exact matches/);
  await page.locator("#reset").click();
  assert.equal(await page.inputValue("#query"), examples.kaveriya);
  assert.equal(await page.locator(".company").count(), 4);
});

test("both filters intersect, clear keeps text, clear search keeps filters", async t => {
  const { page } = await open(t);
  await entered(page, examples.textiles);
  await page.selectOption("#state", "West Bengal");
  await page.selectOption("#status", "Active");
  assert.deepEqual(await numbers(page), ["U64234WB1998PTC181515"]);
  await page.selectOption("#state", "Delhi");
  assert.deepEqual(await numbers(page), []);
  assert.match(await page.locator("#results").innerText(), /No matches with these filters/);
  await capture(page, "04-filter-recovery");
  await page.getByRole("button", { name: "Show all matches" }).click();
  assert.equal(await page.inputValue("#query"), examples.textiles);
  assert.equal((await numbers(page)).length, 3);
  await page.selectOption("#state", "Karnataka");
  await page.locator("#clear-query").click();
  assert.equal(await page.inputValue("#state"), "Karnataka");
  assert.equal(await page.locator("#examples").isVisible(), true);
});

test("exact, incomplete, mistyped and malformed numbers are visibly different", async t => {
  const { page } = await open(t);
  await entered(page, "U111");
  assert.match(await page.locator("#results").innerText(), /at least the first 12/);
  await entered(page, examples.number.slice(0, 12));
  assert.equal(await page.locator(".reason").textContent(), "Partial number");
  await entered(page, "U53131KA2023PTC103015");
  assert.equal(await page.inputValue("#query"), "U53131KA2023PTC103015");
  assert.deepEqual(await numbers(page), [examples.number]);
  assert.equal(await page.locator(".reason").textContent(), "Possible number match");
  assert.match(await page.locator(".hint").innerText(), /Check the full number/);
  await capture(page, "05-possible-number");
  await entered(page, "U53131KA2023@TC103015");
  assert.match(await page.locator("#results").innerText(), /Check the company number/);
  assert.deepEqual(await numbers(page), []);
  await entered(page, examples.number + "\ufeff");
  assert.equal(await page.inputValue("#query"), examples.number + "\ufeff");
  assert.match(await page.innerText("#results"), /Check the company number/);
  assert.deepEqual(await numbers(page), []);
  await entered(page, "U86183KA1989PTC120002");
  assert.deepEqual(await numbers(page), ["U86183KA1989PTC120002"]);
  assert.match(await page.innerText(".company"), /20 Dec 1989/);
});

test("incomplete names, aliases, typos, punctuation, whitespace and a large paste recover cleanly", async t => {
  const { page } = await open(t);
  await entered(page, "Everlne Foods Pvt Ltd");
  assert.match(await page.locator(".reason").innerText(), /Former name · Similar spelling/);
  await entered(page, "   ");
  assert.equal(await page.locator("#examples").isVisible(), true);
  await entered(page, "!@#$%");
  assert.match(await page.locator("#results").innerText(), /letters or numbers/);
  await entered(page, "x".repeat(100000));
  assert.match(await page.locator("#results").innerText(), /too long/);
  await entered(page, "Gir");
  assert.equal((await numbers(page)).length, 20);
  await page.getByRole("button", { name: "Show 4 more" }).click();
  assert.equal((await numbers(page)).length, 24);
  assert.match(await page.locator("#announce").innerText(), /24 of 24/);
  assert.equal(await page.locator(".company:focus").count(), 1);
  await entered(page, "Healthcare");
  await page.locator(".more").click();
  await page.locator(".more").click();
  await page.locator(".more").click();
  assert.equal(new Set(await numbers(page)).size, 65);
});

test("keyboard can operate controls, dismiss tips and restore focus after clearing", async t => {
  const { page } = await open(t);
  const focused = () => page.evaluate(() => document.activeElement.id);
  await page.keyboard.press("Tab");
  assert.equal(await focused(), "tips");
  await page.keyboard.press("Enter");
  assert.equal(await focused(), "close-guide");
  await page.keyboard.press("Escape");
  assert.equal(await focused(), "tips");
  await page.keyboard.press("Tab");
  assert.equal(await focused(), "query");
  await page.keyboard.type("Falconry India Private Limited");
  await page.keyboard.press("Enter");
  assert.equal((await numbers(page)).length, 9);
  await page.keyboard.press("Tab");
  assert.equal(await focused(), "clear-query");
  await page.keyboard.press("Tab");
  assert.equal(await focused(), "state");
  await page.keyboard.press("k");
  assert.equal(await page.inputValue("#state"), "Karnataka");
  // Typeahead already selected the value. Enter opens the native options list.
  await page.keyboard.press("Enter");
  assert.equal(await page.locator("#state:open").count(), 1);
  await page.keyboard.press("Escape");
  assert.equal((await numbers(page)).length, 2);
  await page.keyboard.press("Tab");
  assert.equal(await focused(), "status");
  await page.keyboard.press("Tab");
  assert.equal(await focused(), "submit");
  await page.keyboard.press("Tab");
  assert.equal(await focused(), "reset");
  await page.keyboard.press("Space");
  assert.equal(await focused(), "query");
  assert.equal((await numbers(page)).length, 9);
});

test("failed download and altered bytes show failure, then Retry reuses the latest request", async t => {
  let attempts = 0;
  const { page, errors } = await open(t, {}, async p => {
    await p.route("**/companies.json", async route => {
      attempts++;
      if (attempts === 1) return route.fulfill({ status: 503, body: "unavailable" });
      if (attempts === 2) {
        const data = await route.fetch();
        const altered = (await data.text()).replace("Falconry", "Xalconry");
        return route.fulfill({ response: data, body: altered });
      }
      return route.continue();
    });
  });
  await page.locator("#failure").waitFor();
  assert.equal(await page.isVisible("#results"), false);
  await entered(page, examples.number);
  await page.locator("#retry").click();
  await page.locator("#failure").waitFor();
  assert.equal(await page.isVisible("#results"), false);
  assert.equal(attempts, 2);
  await entered(page, examples.alias);
  await page.locator("#retry").click();
  await page.locator(".company").waitFor();
  assert.deepEqual(await numbers(page), ["U91543WB1991PTC100411"]);
  assert.equal(attempts, 3);
  assert.ok(errors.some(e => e.includes("503")));
  assert.ok(errors.some(e => /integrity|digest/i.test(e)), errors.join(" "));
  for (const error of errors) assert.match(error, /503|integrity|digest|companies\.json|Failed to load resource/i);
  errors.length = 0; // Only the two intentional resource failures above are expected.
});

test("edits during loading, rapid changes, composition and filter changes use only the final input", async t => {
  let release;
  const pending = new Promise(resolve => { release = resolve; });
  const { page } = await open(t, {}, p => p.route("**/companies.json", async route => {
    await pending;
    await route.continue();
  }));
  await page.locator("#query").fill("Gir");
  await page.locator("#query").fill(examples.alias);
  assert.equal(await page.isVisible("#results"), false);
  release();
  await page.locator(".company").first().waitFor();
  assert.deepEqual(await numbers(page), ["U91543WB1991PTC100411"]);
  await page.evaluate(() => {
    const q = document.getElementById("query");
    q.dispatchEvent(new CompositionEvent("compositionstart"));
    for (const value of ["Gir", "Foods", "no match", "Falconry India Private Limited"]) {
      q.value = value;
      q.dispatchEvent(new Event("input"));
    }
    q.dispatchEvent(new CompositionEvent("compositionend"));
    const state = document.getElementById("state");
    state.value = "Karnataka";
    state.dispatchEvent(new Event("change"));
  });
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  assert.deepEqual(await numbers(page), [examples.number, "U86183KA1989PTC120002"]);
});

test("desktop and touch layouts preserve identity fields and readable controls down to 320px", async t => {
  const { page } = await open(t, { hasTouch: true, isMobile: true, viewport: { width: 360, height: 800 } });
  await capture(page, "06-mobile-search");
  await page.locator(".example").first().tap();
  assert.equal(await page.evaluate(() => document.activeElement.id), "results");
  await capture(page, "07-mobile-comparison");
  for (const width of [320, 360, 390, 414, 768, 1024, 1366]) {
    await page.setViewportSize({ width, height: 800 });
    assert.deepEqual(await numbers(page), [examples.number, "U86183KA1989PTC120002"]);
    const failures = await page.evaluate(() => {
      const problems = [];
      if (document.documentElement.scrollWidth > innerWidth) problems.push("horizontal scroll");
      const ctx = document.createElement("canvas").getContext("2d");
      for (const control of document.querySelectorAll("select, #query")) {
        const style = getComputedStyle(control);
        ctx.font = [style.fontWeight, style.fontSize, style.fontFamily].join(" ");
        const room = control.clientWidth - parseFloat(style.paddingLeft) -
          (control.id === "query" ? 8 : parseFloat(style.paddingRight));
        const labels = control.id === "query" ? [control.placeholder] : [...control.options].map(o => o.label);
        for (const label of labels) {
          if (ctx.measureText(label).width > room + 1) problems.push(`${label} clipped in ${room}px`);
        }
      }
      for (const el of document.querySelectorAll(".company, .identity, .detail, .number, .company h3")) {
        if (el.clientWidth && el.scrollWidth > el.clientWidth + 1) problems.push(el.className);
      }
      return problems;
    });
    assert.deepEqual(failures, [], `${width}px: ${failures.join(", ")}`);
  }
});

test("typed markup and injected fixture values are rendered as inert text", async t => {
  const { page } = await open(t);
  await entered(page, "<img src=x onerror=alert(1)>");
  assert.equal(await page.locator("main img").count(), 0);
  const text = await page.evaluate(async () => {
    const { renderResults } = await import(new URL("./view.js", document.querySelector("script").src));
    const original = "<img src=bad onerror=alert(2)>";
    const company = { company_number: "1", name: original, state: "Delhi", status: "Active", incorporated: "1990-01-01" };
    const hits = [{ number: "1", evidence: [{ field: "current", mode: "exact", original, distance: 0 }] }];
    const section = document.createElement("section");
    renderResults(section, { state: "results", hits, exactTotal: 1, exactEligible: 1 }, new Map([["1", company]]));
    return [section.querySelector("img") === null, section.querySelector("h3").textContent];
  });
  assert.deepEqual(text, [true, "<img src=bad onerror=alert(2)>"]);
});

test("a blocked entry script leaves a reload path instead of claiming no matches", async t => {
  const { page, errors } = await open(t, {}, p => p.route("**/main.js", r => r.abort()));
  assert.equal(await page.locator("#query").isDisabled(), true);
  assert.equal(await page.locator("#results").isVisible(), false);
  assert.equal(await page.locator("#boot a").isVisible(), true);
  assert.ok(errors.some(e => e.endsWith("/main.js")));
  for (const error of errors) assert.match(error, /main\.js|Failed to load resource/);
  errors.length = 0;
  await page.unroute("**/main.js");
  await page.locator("#boot a").click();
  await page.locator("#examples").waitFor();
});

test("pasted line breaks preserve word boundaries and both field reasons are readable", async t => {
  const { page } = await open(t);
  await page.locator("#query").evaluate(input => {
    const content = new DataTransfer();
    content.setData("text/plain", "Everline\r\nFoods Pvt Ltd");
    input.dispatchEvent(new ClipboardEvent("paste", { clipboardData: content, cancelable: true }));
  });
  await page.locator(".former").waitFor();
  assert.equal(await page.inputValue("#query"), examples.alias);
  assert.deepEqual(await numbers(page), ["U91543WB1991PTC100411"]);
  await entered(page, "Ind");
  await page.locator(".more").click();
  const row = page.locator(".company").filter({ hasText: "Udayan Textiles India Private Limited" })
    .filter({ hasText: "Indrayani Foods Private Limited" });
  assert.equal(await row.count(), 1);
  assert.deepEqual(await row.locator(".reason").allInnerTexts(), ["Former name · Starts with your text", "Contains your text"]);
});

test("retry requires explicit keyboard acceptance, preserves raw spelling and supports Undo", async t => {
  const { page } = await open(t);
  const raw = "  Everlne   Foods ";
  await entered(page, raw);
  await page.keyboard.press("Enter");
  assert.equal(await page.inputValue("#query"), raw);
  assert.deepEqual(await numbers(page), []);
  assert.match(await page.innerText("#announce"), /Try Everline Foods/);
  for (let i = 0; i < 5; i++) await page.keyboard.press("Tab");
  assert.equal(await page.innerText("button:focus"), "Try Everline Foods");
  await capture(page, "08-spelling");
  await page.keyboard.press("Enter");
  assert.equal(await page.inputValue("#query"), "Everline Foods");
  assert.equal(await page.locator("#results:focus").count(), 1);
  assert.deepEqual(await numbers(page), ["U91543WB1991PTC100411"]);
  assert.equal(await page.innerText(".former"), "Formerly " + examples.alias);
  assert.match(await page.innerText(".reason"), /Former name/);
  await capture(page, "09-former-recovery");
  await page.keyboard.press("Tab");
  assert.equal(await page.innerText("button:focus"), "Undo");
  await page.keyboard.press("Space");
  assert.equal(await page.inputValue("#query"), raw);
  assert.deepEqual(await numbers(page), []);
});

test("retry never survives an edit, changed eligibility, new number or restart", async t => {
  const { page } = await open(t);
  await entered(page, "Everlne Foods");
  await page.selectOption("#state", "Delhi");
  assert.equal(await page.locator(".spelling").count(), 0);
  await page.selectOption("#state", "West Bengal");
  await page.selectOption("#status", "Active");
  await page.locator(".spelling").click();
  assert.deepEqual(await numbers(page), ["U91543WB1991PTC100411"]);
  await page.selectOption("#state", "Delhi");
  assert.match(await page.innerText("#results"), /No matches with these filters/);
  await page.locator(".undo button").click();
  assert.equal(await page.inputValue("#state"), "Delhi");
  assert.equal(await page.inputValue("#status"), "Active");
  assert.equal(await page.inputValue("#query"), "Everlne Foods");
  await page.locator("#reset").click();
  const stale = await page.evaluate(() => {
    const q = document.getElementById("query");
    const old = document.querySelector(".spelling");
    q.value = "Everline Goods";
    q.dispatchEvent(new Event("input"));
    old.click();
    return [q.value, document.getElementById("results").hidden];
  });
  assert.deepEqual(stale, ["Everline Goods", true]);
  await page.locator("#results:not([hidden])").waitFor();
  assert.equal(await page.locator(".spelling").count(), 0);
  await entered(page, "Everlne Foods");
  await entered(page, examples.number);
  assert.equal(await page.locator(".spelling").count(), 0);
  assert.deepEqual(await numbers(page), [examples.number]);
  await entered(page, "Everlne Foods");
  await page.locator(".spelling").click();
  await page.locator("#clear-query").click();
  await entered(page, "Healthcare");
  assert.equal(await page.locator(".spelling").count(), 0);
  assert.match(await page.innerText(".hint"), /Narrow/);
});

test("retry on touch preserves both plausible entities and clears Undo on manual edits", async t => {
  const { page } = await open(t, { hasTouch: true, isMobile: true, viewport: { width: 360, height: 800 } });
  await entered(page, "Falcorny Healthcare");
  await page.locator(".spelling").tap();
  assert.deepEqual(await numbers(page), [examples.number, "U86183KA1989PTC120002"]);
  await capture(page, "10-touch-retry");
  await page.setViewportSize({ width: 320, height: 800 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.locator(".undo button").tap();
  assert.equal(await page.inputValue("#query"), "Falcorny Healthcare");
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.locator(".spelling").tap();
  await entered(page, "Everline Goods");
  assert.equal(await page.locator(".spelling").count(), 0);
  assert.deepEqual(await numbers(page), []);
});

test("every offered retry returns the full eligible set through the visible control", async t => {
  const { page } = await open(t);
  const labels = JSON.parse(readFileSync("verification/supplement-v1.json"));
  const rows = JSON.parse(readFileSync(`dist/${timing.asset}/companies.json`));
  const words = name => name.toLowerCase().match(/[a-z]+/g) ?? [];
  const solved = [];
  for (const part of ["development", "evaluation"]) {
    let count = 0;
    for (const c of labels[part]) {
      for (const key of ["state", "status"]) {
        await page.selectOption("#" + key, c.filters?.[key] ?? "");
      }
      await entered(page, c.query);
      assert.equal(await page.inputValue("#query"), c.query);
      if (c.kind !== "direct") assert.deepEqual(await numbers(page), [], c.query);
      const button = page.locator("button.spelling");
      if (!await button.count()) continue;
      assert.ok(c.target, c.query);
      assert.equal(await button.innerText(), "Try " + c.target);
      const expected = rows.filter(row =>
        Object.entries(c.filters ?? {}).every(([k,v]) => row[k] === v) &&
        [row.name, row.old_name].some(name => words(c.target).every(w => words(name).includes(w))));
      await button.click();
      assert.equal(await page.inputValue("#query"), c.target);
      assert.deepEqual((await numbers(page)).sort(), expected.map(r => r.company_number).sort(), c.query);
      await page.locator(".undo button").click();
      assert.equal(await page.inputValue("#query"), c.query);
      count++;
    }
    solved.push(count);
  }
  assert.deepEqual(solved, [7, 6]);
});

test("all labelled number repairs stay tentative and input is unchanged", async t => {
  const { page } = await open(t);
  const cases = readFileSync("experiments/fixtures/queries-v1.jsonl", "utf8").trim().split("\n")
    .map(line => JSON.parse(line)).filter(c => c.category.startsWith("id_"));
  assert.equal(cases.length, 27);
  for (const c of cases) {
    await entered(page, c.query);
    assert.equal(await page.inputValue("#query"), c.query);
    assert.deepEqual(await numbers(page), c.expected, c.id);
    assert.equal(await page.innerText(".reason.tentative"),
      c.category === "id_partial" ? "Partial number" : "Possible number match");
    assert.equal(await page.locator(".spelling").count(), 0);
  }
});

test("sample fresh navigation and 30 interactions at each of two viewport widths", async t => {
  for (const width of [1366, 360]) {
    const { page } = await open(t, { viewport: { width, height: 800 } }, p => p.addInitScript(() => {
      const observer = new MutationObserver(() => {
        if (document.querySelector("#examples:not([hidden])")) {
          window.readyTime = performance.now();
          observer.disconnect();
        }
      });
      observer.observe(document, { subtree: true, attributes: true, childList: true });
    }));
    await page.locator("#examples").waitFor();
    const metrics = await page.evaluate(async samples => {
      const query = document.getElementById("query");
      const state = document.getElementById("state");
      const times = [];
      const domTimes = [];
      const actions = [
        [query, samples.number, "1 exact match"], [query, samples.twins, "2 exact matches"],
        [query, "Everlne Foods Pvt Ltd", "1 possible match"], [query, "Gir", "24 matches"],
        [query, "Healthcare", "65 matches"], [query, samples.textiles, "3 exact matches"],
        [state, "Delhi", "No matches with these filters"], [state, "", "3 exact matches"],
        [query, "U53131KA2023PTC103015", "1 possible match"], [query, "x".repeat(1000), "Search is too long"]
      ];
      for (let i = 0; i < 3; i++) {
        for (const [field, value, expected] of actions) {
          const change = new Promise(resolve => {
            const observer = new MutationObserver(() => {
              observer.disconnect();
              resolve(performance.now());
            });
            observer.observe(document.getElementById("results"), { childList: true });
          });
          const start = performance.now();
          field.value = value;
          field.dispatchEvent(new Event(field === query ? "input" : "change", { bubbles: true }));
          // Include a rendering opportunity after the application's scheduled DOM update.
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          if (!document.querySelector("#results h2").textContent.startsWith(expected)) {
            throw new Error("Stale or incorrect heading for " + expected);
          }
          times.push(performance.now() - start);
          domTimes.push((await change) - start);
        }
      }
      times.sort((a, b) => a - b);
      domTimes.sort((a, b) => a - b);
      return { readyMs: window.readyTime, domP95Ms: domTimes[28], n: times.length, medianMs: (times[14] + times[15]) / 2,
        p95Ms: times[Math.ceil(0.95 * times.length) - 1], maxMs: times.at(-1) };
    }, examples);
    assert.equal(metrics.n, 30);
    assert.ok(metrics.readyMs > 0);
    console.log("Unthrottled browser sample", width, JSON.stringify(metrics));
    timing.interaction[width] = metrics;
  }
});

test("production engine and first batch rendering costs are measured separately", async t => {
  for (const width of [1366, 360]) {
    const { page } = await open(t, { viewport: { width, height: 800 } });
    timing.stages[width] = await page.evaluate(async sample => {
      const path = name => new URL(name, document.querySelector("script").src);
      const { loadSnapshot } = await import(path("data.js"));
      const { search } = await import(path("search.js"));
      const { renderResults } = await import(path("view.js"));
      const db = await loadSnapshot(document.querySelector("meta[name=data-integrity]").content);
      const region = document.getElementById("results");
      document.getElementById("examples").hidden = true;
      const tasks = { id: sample.number, name: sample.twins, prefix: "Gir", broad: "Healthcare",
        typo: "Everlne Foods Pvt Ltd", short: "Everlne Foods", negative: "Everline Goods",
        long: "x".repeat(100000), bounded: "x".repeat(256) };
      const result = {};
      for (let i = -3; i < 30; i++) {
        for (const [key, raw] of Object.entries(tasks)) {
          const start = performance.now();
          const response = search(db, { raw });
          const matched = performance.now();
          renderResults(region, response, db.companies, () => {}, () => {});
          region.getBoundingClientRect(); // Include style and layout, exclude paint.
          const end = performance.now();
          if (i < 0) continue;
          const costs = result[key] ??= { hits: response.hits.length, engine: [], render: [] };
          costs.engine.push(matched - start);
          costs.render.push(end - matched);
        }
      }
      for (const costs of Object.values(result)) {
        for (const key of ["engine", "render"]) {
          const times = costs[key].sort((a, b) => a - b);
          costs[key] = { n: times.length, p95Ms: times[28], maxMs: times.at(-1) };
        }
      }
      return result;
    }, examples);
    assert.equal(timing.stages[width].broad.hits, 65);
    assert.equal(timing.stages[width].short.hits, 0);
  }
  if (process.env.FILESURE_TIMING) {
    writeFileSync(process.env.FILESURE_TIMING, JSON.stringify(timing, null, 2) + "\n");
  }
});
