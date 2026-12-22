// Runs the whole crawler with fake Tavily and Firecrawl answers:
// no network, no credits and no real keys. All companies are made up.
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import axios from "axios"; // the Tavily SDK sends its requests with axios
import { crawlBusinesses } from "../src/services/crawlBusinesses.js";

const KEYS = { TAVILY_API_KEY: "tvly-fake-key", FIRECRAWL_API_KEY: "fc-fake-key" };
const realKeys = {};
let warnings;

// Make Tavily return these pages: [url, title]
const searchReturns = (pages) =>
  mock.method(axios, "request", async () => ({
    data: {
      images: [],
      results: pages.map(([url, title]) => ({ url, title, content: "", score: 0.9 })),
    },
  }));

// Make Firecrawl answer with text for a known site, or with an error status
const firecrawlReturns = (answers) =>
  mock.method(globalThis, "fetch", async (_address, request) => {
    const site = new URL(JSON.parse(request.body).url).hostname;
    const answer = answers[site] ?? answers.default;
    if (typeof answer === "number") return new Response("{}", { status: answer });
    return new Response(JSON.stringify({ data: { markdown: answer, metadata: { title: site } } }));
  });
const sitesRead = (fetchMock) =>
  fetchMock.mock.calls.map((call) => new URL(JSON.parse(call.arguments[1].body).url).hostname);

beforeEach(() => {
  for (const [name, value] of Object.entries(KEYS)) {
    realKeys[name] = process.env[name];
    process.env[name] = value;
  }
  warnings = [];
  mock.method(console, "warn", (message) => warnings.push(message));
});
afterEach(() => {
  mock.restoreAll();
  for (const [name, value] of Object.entries(realKeys)) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
});

describe("crawlBusinesses", () => {
  it("searches, reads the company websites and returns their details", async () => {
    const search = searchReturns([
      ["https://www.verma.in/", "Verma Movers"],
      ["https://www.justdial.com/Pune", "Movers"],
      ["https://in.linkedin.com/company/verma", "Verma Movers"],
      ["https://blog.example.com/x", "Top 10 Logistics Companies in Pune"],
      ["http://localhost/admin", "Admin"],
      ["https://sharma.in/", "Sharma Cargo"],
    ]);
    const fetchMock = firecrawlReturns({
      "www.verma.in": "Verma Movers Pvt Ltd\n\nPlot 5, MIDC Road, Pune 411026\n\n9812345670 info@verma.in",
      "sharma.in": "Welcome",
    });

    assert.deepEqual(await crawlBusinesses(" logistics ", "Pune"), [
      {
        website: "https://www.verma.in/",
        companyName: "Verma Movers Pvt Ltd",
        emails: ["info@verma.in"],
        phones: ["+919812345670"],
        address: "Plot 5, MIDC Road, Pune 411026",
      },
      // Read successfully but with few details: still returned, nothing invented
      { website: "https://sharma.in/", companyName: null, emails: [], phones: [], address: null },
    ]);
    assert.equal(search.mock.callCount(), 1);
    assert.equal(search.mock.calls[0].arguments[0].data.query, "logistics services Pune about us our services");
    assert.deepEqual(sitesRead(fetchMock), ["www.verma.in", "sharma.in"]);
    assert.deepEqual(warnings, []);
  });

  it("reads at most 5 websites, even if some fail", async () => {
    searchReturns([1, 2, 3, 4, 5, 6, 7, 8].map((n) => [`https://site${n}.in/`, `Site ${n}`]));
    const fetchMock = firecrawlReturns({ default: "Welcome", "site2.in": 500 });
    const businesses = await crawlBusinesses("logistics", "Pune");
    assert.deepEqual(sitesRead(fetchMock), ["site1.in", "site2.in", "site3.in", "site4.in", "site5.in"]);
    assert.equal(businesses.length, 4);
  });

  it("reads websites one at a time", async () => {
    searchReturns([["https://a1.in/", "A"], ["https://b1.in/", "B"], ["https://c1.in/", "C"]]);
    let running = 0;
    let mostAtOnce = 0;
    mock.method(globalThis, "fetch", async () => {
      running += 1;
      mostAtOnce = Math.max(mostAtOnce, running);
      await new Promise((done) => setTimeout(done, 5));
      running -= 1;
      return new Response(JSON.stringify({ data: { markdown: "Welcome" } }));
    });
    await crawlBusinesses("logistics", "Pune");
    assert.equal(mostAtOnce, 1);
  });

  it("reads only one page of each website", async () => {
    searchReturns([
      ["https://www.verma.in/about", "About"],
      ["https://verma.in/contact", "Contact"],
      ["https://sharma.in/", "Sharma"],
    ]);
    const fetchMock = firecrawlReturns({ default: "Welcome" });
    await crawlBusinesses("logistics", "Pune");
    assert.deepEqual(sitesRead(fetchMock), ["www.verma.in", "sharma.in"]);
  });

  it("skips a failed website, returns the others and logs no private values", async () => {
    searchReturns([
      ["https://broken.in/page?token=PRIVATE", "Broken"],
      ["https://verma.in/", "Verma"],
    ]);
    firecrawlReturns({ "broken.in": 500, "verma.in": "info@verma.in" });
    const businesses = await crawlBusinesses("logistics", "Pune");
    assert.deepEqual(businesses.map((business) => business.website), ["https://verma.in/"]);
    assert.deepEqual(warnings, ["Skipped broken.in: Firecrawl failed with status 500"]);
  });

  it("throws if every website fails, without exposing keys or full URLs", async () => {
    searchReturns([
      ["https://a1.in/?token=PRIVATE", "A"],
      ["https://b1.in/?token=PRIVATE", "B"],
    ]);
    firecrawlReturns({ default: 401 });
    await assert.rejects(crawlBusinesses("logistics", "Pune"), {
      message: "None of the 2 websites could be read. Last problem: Firecrawl rejected the API key",
    });
    assert.equal(warnings.length, 2);
    assert.doesNotMatch(warnings.join(), /PRIVATE|fake-key/);
  });

  it("returns an empty list when there are no company websites", async () => {
    searchReturns([["https://www.justdial.com/Pune", "Movers"]]);
    const fetchMock = firecrawlReturns({ default: "Welcome" });
    assert.deepEqual(await crawlBusinesses("logistics", "Pune"), []);
    searchReturns([]);
    assert.deepEqual(await crawlBusinesses("logistics", "Pune"), []);
    assert.equal(fetchMock.mock.callCount(), 0);
  });

  it("passes on a search error without the key, and reads nothing", async () => {
    mock.method(axios, "request", async () => {
      throw new Error(`Search broke for ${KEYS.TAVILY_API_KEY}`);
    });
    const fetchMock = firecrawlReturns({ default: "Welcome" });
    await assert.rejects(crawlBusinesses("logistics", "Pune"), (error) => {
      assert.equal(error.name, "TavilySearchError");
      assert.ok(!error.message.includes(KEYS.TAVILY_API_KEY));
      return true;
    });
    assert.equal(fetchMock.mock.callCount(), 0);
  });

  it("requires an industry and a location before searching", async () => {
    const search = searchReturns([]);
    for (const value of [undefined, null, 5, "", "  "]) {
      await assert.rejects(crawlBusinesses(value, "Pune"), /Industry is required/);
      await assert.rejects(crawlBusinesses("logistics", value), /Location is required/);
    }
    assert.equal(search.mock.callCount(), 0);
  });
});
