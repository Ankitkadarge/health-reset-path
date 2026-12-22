// The join form in a real browser at phone size (iPhone 13). Needs Playwright and a running site; not part of npm test.
// Run: npm run check:join-form -- https://health-reset-path.vercel.app   (or http://localhost:3000)
// It fills in the form in the browser only and never sends it. Name used: "Rajendra (TEST)".
// 1. Tap 3 months, go back, tap 12: step 2 shows 12, also after a reload.
// 2. Switching the page from English to Hindi moves "Language for Saathi" to Hindi.
// 3. en, step 2, to Hindi, back to English, pick Kannada, to Hindi again: Saathi stays Kannada, also after a reload.
// Next.js keeps pages that were left hidden in the page (cacheComponents), so only the visible form is read.
const { chromium, devices } = require("playwright");
const base = (process.argv[2] || "").replace(/\/$/, "");
if (!base) { console.error("Give the site address, e.g. npm run check:join-form -- http://localhost:3000"); process.exit(2); }

const results = [];
const check = (name, pass, detail) => { results.push(pass); console.log(`${pass ? "PASS" : "FAIL"}  ${name}  (${detail})`); };

async function fresh(browser) {
  const page = await (await browser.newContext({ ...devices["iPhone 13"] })).newPage();
  const vis = (sel) => page.locator(`form:visible ${sel}`);
  const picked = (name) => vis(`input[name="${name}"]:checked`).getAttribute("value");
  const step2 = async () => {
    await page.locator('form:visible input[name="programme_months"], form:visible input[type="checkbox"]').first().waitFor({ state: "attached" });
    await page.waitForTimeout(800); // the kept answers load
    if (!(await vis('input[name="programme_months"]').count())) {
      // The box is usable once the database has said whether demo mode is on (the consent wording depends on it).
      await vis('input[type="checkbox"]:not([disabled])').first().waitFor({ state: "attached", timeout: 20000 });
      await vis('input[type="checkbox"]').first().check({ force: true });
      await vis("button.button-primary").last().click();
    }
    await vis('input[name="programme_months"]').first().waitFor();
    await page.waitForTimeout(500);
  };
  const switchTo = async (l) => {
    await page.locator(`header a[hreflang="${l}"]`).first().click();
    await page.waitForURL(new RegExp(`/${l}/start`));
    await step2();
  };
  const tapProgramme = async (m) => {
    await page.goto(`${base}/en`);
    // The landing page shows one programme at a time: pick its length first (a radio button), then tap its button.
    // Scrolled to the middle first: at the bottom edge, the phone's own "Start your programme" bar would take the tap.
    const length = page.locator(`.lp-seg input[name="lp-months"][value="${m}"]`);
    if (await length.count()) {
      await length.evaluate((el) => el.scrollIntoView({ block: "center" }));
      await length.check({ force: true });
    }
    await page.locator(`a[href="/en/start?months=${m}"]:visible`).first().click();
    await page.waitForURL(/\/en\/start/);
    await step2();
  };
  return { page, vis, picked, step2, switchTo, tapProgramme };
}

(async () => {
  const browser = await chromium.launch();

  { // 1 and 2
    const { page, vis, picked, step2, switchTo, tapProgramme } = await fresh(browser);
    await tapProgramme("3");
    await vis("#f-name").fill("Rajendra (TEST)");
    const first = await picked("programme_months");
    await page.goBack(); await page.waitForURL(/\/en$/);
    await tapProgramme("12");
    const second = await picked("programme_months");
    check("1. Tap 3, go back, tap 12: step 2 shows 12", first === "3" && second === "12", `${first} then ${second}`);
    await page.reload(); await step2();
    check("1. ...and after a reload", (await picked("programme_months")) === "12", `${await picked("programme_months")}`);
    const before = await picked("language");
    await switchTo("hi");
    const after = await picked("language");
    check("2. English to Hindi: Language for Saathi follows to Hindi", before === "en" && after === "hi", `${before} then ${after}`);
    const name = await vis("#f-name").inputValue();
    check("1+2. Other answers kept", name === "Rajendra (TEST)" && (await picked("programme_months")) === "12", `name ${name}`);
    await page.context().close();
  }

  { // 3
    const { page, vis, picked, step2, switchTo } = await fresh(browser);
    await page.goto(`${base}/en/start`); await step2();
    await vis("#f-name").fill("Rajendra (TEST)");
    await vis('input[name="programme_months"][value="12"]').check({ force: true });
    const path = [`en ${await picked("language")}`];
    await switchTo("hi"); path.push(`hi ${await picked("language")}`);
    await switchTo("en"); path.push(`en ${await picked("language")}`);
    await vis('input[name="language"][value="kn"]').check({ force: true });
    await page.waitForTimeout(300); path.push(`picked ${await picked("language")}`);
    await switchTo("hi");
    const again = await picked("language"); path.push(`hi again ${again}`);
    const name = await vis("#f-name").inputValue();
    const months = await picked("programme_months");
    check("3. Picked Kannada stays after en > hi > en > pick Kannada > hi", again === "kn", path.join(", "));
    await page.reload(); await step2();
    check("3. ...and after a reload", (await picked("language")) === "kn", `${await picked("language")}`);
    check("3. Other answers kept", name === "Rajendra (TEST)" && months === "12", `name ${name}, months ${months}`);
    await page.context().close();
  }

  await browser.close();
  const failed = results.filter((p) => !p).length;
  console.log(failed ? `${failed} FAILED` : "ALL PASSED");
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error("ERROR:", e.message.split("\n")[0], "| results so far:", results.length); process.exit(2); });
