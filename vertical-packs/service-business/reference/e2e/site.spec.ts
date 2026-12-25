import { createServer, type Server } from "node:http";
import { deflateSync, crc32 } from "node:zlib";
import { expect, test, type Page } from "@playwright/test";
import { TIME_ZONE } from "../src/lib/time";
import { RESEARCH } from "../src/seed/research-data";

let mails: { subject: string; text: string; to: string[] }[] = [];
let mailStatus = 200;
let server: Server;
let ip = 0;

test.beforeAll(async () => {
  server = createServer((req, res) => {
    let b = "";
    req.on("data", (c) => (b += c));
    req.on("end", () => { if (mailStatus === 200) mails.push(JSON.parse(b)); res.statusCode = mailStatus; res.end("{}"); });
  });
  await new Promise<void>((r) => server.listen(3112, r));
});
test.afterAll(() => { server.close(); });
test.beforeEach(async ({ context }) => { mails = []; mailStatus = 200; await context.setExtraHTTPHeaders({ "x-forwarded-for": `10.0.0.${++ip}` }); });

async function signIn(page: Page) {
  await page.goto("/admin");
  await page.getByLabel("Email").fill(process.env.ADMIN_EMAIL!);
  await page.getByLabel("Password").fill(process.env.E2E_ADMIN_PASSWORD!);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Home", level: 1 })).toBeVisible();
}
async function fill(page: Page, email: string, dog = "Olive") {
  await page.getByLabel("Which service?").selectOption("Dog walking");
  await page.getByLabel("Which dates?").fill("Next Monday");
  await page.getByLabel("Your dog's name").fill(dog);
  await page.getByLabel("Your dog's size").fill("Small");
  await page.getByLabel("Does your dog get along").fill("Yes");
  await page.getByLabel("Where are you?").fill("94610");
  await page.getByLabel("Your email").fill(email);
}
const send = (page: Page) => page.getByRole("button", { name: "Send my request" }).click();
const noSideScroll = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

test("the page says what is offered and makes nothing up", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("h1")).toHaveText("Jackie's Walks");
  await expect(page.locator("[data-service]")).toHaveCount(2);
  await expect(page.locator("[data-price]").first()).toHaveText("Ask me for a price");
  const html = await page.content();
  const words = await page.locator("body").innerText();
  expect(html).not.toContain("jackiewalks@gmail.com");
  expect(words).not.toMatch(/waitlist|trusted|insured|\$\d/i);
  await expect(page.getByRole("link", { name: "Powered by Appnomics" })).toBeVisible();
});

test("a customer picks a stay and the form has it chosen", async ({ page }) => {
  await page.goto("/");
  await page.locator('[data-service="dog-stays-at-my-home"] a').click();
  await expect(page.getByLabel("Which service?")).toHaveValue("Dog stays at my home");
});

test("missing answers are named and nothing typed is lost", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Your dog's name").fill("Olive");
  await send(page);
  await expect(page.locator("[data-error]").first()).toBeVisible();
  await expect(page.getByLabel("Which service?")).toBeFocused();
  await expect(page.getByLabel("Your dog's name")).toHaveValue("Olive");
});

test("a request reaches the owner, who accepts it, undoes it and writes a note", async ({ page }) => {
  await page.goto("/?src=instagram");
  await fill(page, "olive@example.com");
  await send(page);
  await expect(page.locator("[data-success]")).toContainText("I will confirm the dates and times");
  await expect.poll(() => mails.length).toBe(1);
  expect(mails[0].subject).toBe("New request on Jackie's Walks");
  expect(mails[0].text).toContain("Olive");
  await signIn(page);
  await expect(page.locator("[data-next]")).toContainText("Answer the request for Olive");
  await page.goto("/admin/requests");
  await expect(page.locator('[data-step="New"] [data-count]')).toHaveText("1");
  await page.locator("[data-entry]", { hasText: "Olive" }).click();
  await expect(page.locator("[data-not-told]")).toBeVisible();
  await expect(page.getByText("from instagram")).toBeVisible();
  await page.getByRole("button", { name: "Accepted" }).click();
  await expect(page.locator("[data-moved]")).toContainText("Moved to Accepted.");
  await expect(page.locator("[data-events]")).toContainText("New to Accepted");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.locator("[data-moved]")).toContainText("Back in New.");
  await page.getByLabel("Your private note").fill("Call after 5");
  await page.getByRole("button", { name: "Save note" }).click();
  await expect(page.locator("[data-saved]")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Your private note")).toHaveValue("Call after 5");
});

test("sending twice stores one", async ({ request }) => {
  const data = { intakeId: "request", submissionKey: "11111111-1111-4111-8111-111111111111", answers: { service: "Dog walking", dates: "Mon", dog_name: "Twice", dog_size: "S", other_dogs: "Yes", where: "94610", email: "twice@example.com" } };
  for (let i = 0; i < 2; i++) expect((await request.post("/api/entries", { data })).status()).toBe(200);
  await expect.poll(() => mails.length).toBe(1);
});

test("too many requests are slowed down, bots are ignored, an outage keeps the answers", async ({ page, context }) => {
  await page.goto("/");
  await fill(page, "kept@example.com", "Kept");
  await context.setExtraHTTPHeaders({ "x-forwarded-for": "10.9.9.1", "x-e2e-fault": "db" });
  await send(page);
  await expect(page.locator("[data-form-error]")).toContainText("Something went wrong");
  await expect(page.getByLabel("Your dog's name")).toHaveValue("Kept");
  await context.setExtraHTTPHeaders({ "x-forwarded-for": "10.9.9.1" });
  await send(page);
  await expect(page.locator("[data-success]")).toBeVisible();
  const answers = { service: "Dog walking", dates: "Mon", dog_name: "Many", dog_size: "S", other_dogs: "Yes", where: "94610", email: "many@example.com" };
  const post = (n: number, extra = {}) => page.request.post("/api/entries", { data: { intakeId: "request", submissionKey: `22222222-2222-4222-8222-22222222222${n}`, answers, ...extra } });
  expect((await post(9, { hp_q7vz3k: "x" })).status()).toBe(200);
  for (let n = 0; n < 4; n++) expect((await post(n)).status()).toBe(200);
  expect((await post(5)).status()).toBe(429);
});

test("a failed email keeps the request and tells the owner", async ({ page }) => {
  mailStatus = 500;
  await page.goto("/");
  await fill(page, "nomail@example.com", "Nomail");
  await send(page);
  await expect(page.locator("[data-success]")).toBeVisible();
  await signIn(page);
  await page.goto("/admin/requests");
  await expect(page.locator("[data-entry]", { hasText: "Nomail" })).toBeVisible();
  await page.goto("/admin");
  await expect(async () => { await page.reload(); await expect(page.locator("[data-problem]").first()).toContainText("was not sent", { timeout: 500 }); }).toPass();
});

test("the owner area is closed to everyone else", async ({ page, request }) => {
  for (const p of ["/admin", "/admin/requests", "/admin/coming-up", "/admin/customers", "/admin/customers/11111111-1111-4111-8111-111111111111", "/admin/business", "/admin/business/brief", "/admin/business/research", "/admin/page", "/admin/services", "/admin/form", "/admin/settings", "/admin/entries/11111111-1111-4111-8111-111111111111"]) {
    await page.goto(p);
    await expect(page).toHaveURL(/\/admin\/sign-in$/);
  }
  expect((await request.get("/admin/export?in=request")).status()).toBe(401);
  await page.getByLabel("Email").fill("someone@example.com");
  await page.getByLabel("Password").fill("wrong");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.locator("[data-form-error]")).toContainText("do not match");
  await expect(page.getByLabel("Email")).toHaveValue("someone@example.com");
});

const later = (n: number) => { const d = new Date(`${new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(new Date())}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

test("an accepted request gets a day, joins Coming up, and leaves it when it is declined", async ({ page }) => {
  await page.goto("/");
  await fill(page, "luna@example.com", "Luna");
  await send(page);
  await expect(page.locator("[data-success]")).toBeVisible();
  await signIn(page);
  await page.goto("/admin/requests");
  await page.locator("[data-entry]", { hasText: "Luna" }).click();
  await expect(page.locator("[data-not-told]")).toBeVisible();
  await expect(page.locator("[data-when]")).toHaveCount(0);
  await page.getByRole("button", { name: "Accepted" }).click();
  const when = page.locator("[data-when]");
  await when.getByRole("button", { name: "Add this day" }).click();
  await expect(when.locator("[data-error]")).toContainText("choose a day");
  await when.getByLabel("Day", { exact: true }).fill(later(-1));
  await when.getByRole("button", { name: "Add this day" }).click();
  await expect(when.locator("[data-error]")).toContainText("has passed");
  await when.getByLabel("Day", { exact: true }).fill(later(1));
  await when.getByLabel("Last day").fill(later(0));
  await when.getByRole("button", { name: "Add this day" }).click();
  await expect(when.locator("[data-error]")).toContainText("before the first");
  await when.getByLabel("Last day").fill(later(3));
  await when.getByLabel("Time").fill("14:30");
  await when.getByRole("button", { name: "Add this day" }).click();
  await expect(when.locator("[data-day]")).toContainText("2:30 PM");
  const url = page.url();
  await page.goto("/admin/coming-up");
  await expect(page.locator(`[data-on="${later(1)}"] [data-visit]`)).toContainText("Luna");
  await page.goto("/admin");
  await expect(page.locator("[data-soon]")).toContainText("Tomorrow");
  await page.goto(url);
  await page.getByRole("button", { name: "Declined" }).click();
  await expect(page.locator("[data-when]")).toContainText("not on your Coming up list");
  await page.goto("/admin/coming-up");
  await expect(page.locator("[data-visit]", { hasText: "Luna" })).toHaveCount(0);
  await page.goto(url);
  await page.locator("[data-day]").getByRole("button", { name: "Remove" }).click();
  await page.locator("[data-day]").getByRole("button", { name: "Remove", exact: true }).click();
  await expect(page.locator("[data-day]")).toHaveCount(0);
});

test("two requests from one email are one customer, whose notes go with the last request", async ({ page }) => {
  for (const dog of ["Poppy", "Fig"]) {
    await page.goto("/");
    await fill(page, "sam@example.com", dog);
    await send(page);
    await expect(page.locator("[data-success]")).toBeVisible();
  }
  await signIn(page);
  await page.goto("/admin/customers?q=sam@example.com");
  await expect(page.locator("[data-person]")).toHaveCount(1);
  await expect(page.locator("[data-person]")).toContainText("2 requests");
  await page.locator("[data-person]").click();
  await expect(page.locator("[data-past]")).toHaveCount(2);
  await expect(page.locator("h1")).toContainText("Fig and Poppy");
  expect(page.url()).not.toContain("sam");
  await page.getByLabel("Their name").fill("Sam Rivera");
  await page.getByLabel("Your private notes").fill("Pulls on the leash");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.locator("[data-saved]")).toBeVisible();
  await page.goto("/admin/customers?q=rivera");
  await expect(page.locator("[data-person]")).toHaveCount(1);
  await page.goto("/");
  expect(await page.content()).not.toContain("Pulls on the leash");
  for (let n = 0; n < 2; n++) {
    await page.goto("/admin/requests?step=all&q=sam@example.com");
    await page.locator("[data-entry]").first().click();
    await page.getByRole("button", { name: "Delete this request" }).click();
    await page.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/requests$/);
  }
  await page.goto("/");
  await fill(page, "sam@example.com", "Poppy");
  await send(page);
  await expect(page.locator("[data-success]")).toBeVisible();
  await page.goto("/admin/customers?q=sam@example.com");
  await page.locator("[data-person]").click();
  await expect(page.getByLabel("Your private notes")).toHaveValue("");
});

test("the owner reads the brief and corrects what we understood, and the site does not change", async ({ page }) => {
  await signIn(page);
  await page.goto("/admin/business");
  await expect(page.locator("[data-care]")).toContainText("home address is never on your site");
  await page.locator("[data-edit] summary").click();
  await page.getByLabel("Your business in a few lines").fill("I only walk small dogs.");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.locator("[data-understood] li")).toHaveText(["I only walk small dogs."]);
  await page.getByRole("link", { name: "Your brief" }).click();
  await expect(page.locator("h1")).toHaveText("Your brief");
  await page.goto("/");
  expect(await page.content()).not.toContain("I only walk small dogs");
});

test("the research is a document only when there is some, and it names its sources", async ({ page }) => {
  await signIn(page);
  await page.goto("/admin/business");
  const doc = page.locator('[data-documents] a[href="/admin/business/research"]');
  await expect(doc).toHaveCount(RESEARCH ? 1 : 0);
  const res = await page.goto("/admin/business/research");
  if (!RESEARCH) return expect(res!.status()).toBe(404);
  await expect(page.locator("[data-business]")).toHaveCount(RESEARCH.businesses.length);
  for (const b of await page.locator("[data-business]").all()) expect(await b.locator('a[href^="https://"]').count()).toBeGreaterThan(0);
  await page.goto("/");
  for (const b of RESEARCH.businesses) expect(await page.content()).not.toContain(b.name);
});

test("the owner sets a price, edits the words, and the site changes", async ({ page }) => {
  await signIn(page);
  await page.goto("/admin/services");
  const walk = page.locator('[data-panel="dog-walking"]');
  await walk.getByLabel("Price", { exact: true }).fill("$25 for 30 minutes");
  await walk.getByRole("button", { name: "Save" }).click();
  await expect(walk.locator("[data-saved]")).toBeVisible();
  await page.goto("/admin/page");
  const hero = page.locator('[data-panel="hero"]');
  await hero.getByLabel("Headline").fill("");
  await hero.getByRole("button", { name: "Save" }).click();
  await expect(hero.locator("[data-error]")).toBeVisible();
  await hero.getByLabel("Headline").fill("Walks with Jackie");
  await hero.getByRole("button", { name: "Save" }).click();
  await expect(hero.locator("[data-saved]")).toBeVisible();
  await page.goto("/");
  await expect(page.locator("h1")).toHaveText("Walks with Jackie");
  await expect(page.locator("[data-price]").first()).toHaveText("$25 for 30 minutes");
});

test("a photo needs a description, then shows on the site", async ({ page }) => {
  const chunk = (t: string, d: Buffer) => { const b = Buffer.concat([Buffer.from(t), d]); const o = Buffer.alloc(b.length + 8); o.writeUInt32BE(d.length); b.copy(o, 4); o.writeUInt32BE(crc32(b), b.length + 4); return o; };
  const head = Buffer.from([0, 0, 0, 40, 0, 0, 0, 50, 8, 2, 0, 0, 0]);
  const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", deflateSync(Buffer.alloc(50 * 121, 120))), chunk("IEND", Buffer.alloc(0))]);
  await signIn(page);
  await page.goto("/admin/page");
  const about = page.locator('[data-panel="about"]');
  await about.locator('input[type="file"]').setInputFiles({ name: "dogs.png", mimeType: "image/png", buffer: png });
  await about.getByRole("button", { name: "Save" }).click();
  await expect(about.locator("[data-error]")).toContainText("describe the photo");
  await about.getByLabel("What the photo shows").fill("Two dogs on a sofa");
  await about.getByRole("button", { name: "Save" }).click();
  await expect(about.locator("[data-saved]")).toBeVisible();
  await page.goto("/");
  const img = page.getByRole("img", { name: "Two dogs on a sofa" });
  await img.scrollIntoViewIfNeeded();
  await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(40);
});

test("the owner changes the questions and the steps", async ({ page }) => {
  await signIn(page);
  await page.goto("/admin/form");
  await page.locator('[data-question="new"] summary').click();
  const add = page.locator('[data-question="new"]');
  await add.getByLabel("Question").fill("Is your dog on medicine?");
  await add.getByRole("button", { name: "Add this question" }).click();
  await expect(page.locator('[data-question="is_your_dog_on_medicine"]')).toBeVisible();
  const steps = page.locator('[data-panel="steps"]');
  await steps.getByLabel("Step 2").fill("Booked");
  await steps.getByLabel("Add a step").fill("Done");
  await steps.getByRole("button", { name: "Save steps" }).click();
  await expect(steps.getByLabel("Step 4")).toHaveValue("Done");
  await page.goto("/admin/requests?step=Booked");
  await expect(page.locator("[data-entry]", { hasText: "Mochi" })).toBeVisible();
  await page.goto("/");
  await expect(page.getByLabel("Is your dog on medicine?")).toBeVisible();
});

test("the spreadsheet has every request once, and samples can go", async ({ page }) => {
  await signIn(page);
  const csv = await (await page.request.get("/admin/export?in=request")).text();
  expect(csv.match(/twice@example\.com/g)).toHaveLength(1);
  expect(csv).toContain("sample.mochi@example.com");
  await page.goto("/admin/requests?step=all&q=biscuit");
  await expect(page.locator("[data-entry]")).toHaveCount(1);
  await page.getByRole("button", { name: "Remove the samples" }).click();
  await expect(page.locator("[data-samples]")).toHaveCount(0);
  await expect(page.locator("[data-entry]")).toHaveCount(0);
});

test("nothing scrolls sideways on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  await noSideScroll(page);
  await page.getByRole("button", { name: "Menu" }).click();
  await expect(page.getByRole("navigation", { name: "Main, small screens" })).toBeVisible();
  await signIn(page);
  for (const p of ["/admin", "/admin/requests", "/admin/coming-up", "/admin/customers", "/admin/customers/11111111-1111-4111-8111-111111111111", "/admin/business", "/admin/business/brief", "/admin/business/research", "/admin/page", "/admin/services", "/admin/form", "/admin/settings"]) { await page.goto(p); await noSideScroll(page); }
});
