// Firecrawl is replaced by a fake fetch: no network, no credits, no real key.
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import { scrapeWebsite } from "../src/integrations/crawler.js";

const KEY = "fc-test-key";
const SITE = "https://example.co.in/";
const realKey = process.env.FIRECRAWL_API_KEY;

// Make fetch answer with the given status and body
const answer = (status, body) =>
  mock.method(globalThis, "fetch", async () => new Response(JSON.stringify(body), { status }));
const page = (markdown, metadata = {}) => ({ success: true, data: { markdown, metadata } });

beforeEach(() => {
  process.env.FIRECRAWL_API_KEY = KEY;
});
afterEach(() => {
  mock.restoreAll();
  if (realKey === undefined) delete process.env.FIRECRAWL_API_KEY;
  else process.env.FIRECRAWL_API_KEY = realKey;
});

describe("scrapeWebsite", () => {
  it("returns the address, title and readable text", async () => {
    const markdown =
      "![logo](https://example.co.in/logo.png)\n\n\n\n# Example Logistics\n" +
      "[About us](https://example.co.in/about)\n[Email us](mailto:info@example.co.in)\n[](tel:+919876543210)";
    const fetchMock = answer(200, page(markdown, { title: " Example Logistics ", statusCode: 200 }));

    assert.deepEqual(await scrapeWebsite("https://EXAMPLE.co.in/?utm_source=x"), {
      url: SITE,
      title: "Example Logistics",
      text: "# Example Logistics\nAbout us\nEmail us info@example.co.in\n +919876543210",
    });

    const [address, request] = fetchMock.mock.calls[0].arguments;
    assert.equal(address, "https://api.firecrawl.dev/v2/scrape");
    assert.equal(request.headers.Authorization, `Bearer ${KEY}`);
    assert.equal(JSON.parse(request.body).url, SITE);
    assert.equal(JSON.parse(request.body).onlyMainContent, false);
  });

  it("does not call Firecrawl for an invalid URL or a missing key", async () => {
    const fetchMock = answer(200, page("text"));
    await assert.rejects(scrapeWebsite("http://localhost"), /Invalid website URL: local network name/);
    await assert.rejects(scrapeWebsite(undefined), /Invalid website URL/);
    process.env.FIRECRAWL_API_KEY = "  ";
    await assert.rejects(scrapeWebsite(SITE), /FIRECRAWL_API_KEY is not set/);
    assert.equal(fetchMock.mock.callCount(), 0);
  });

  it("explains API errors without repeating the key, and does not retry", async () => {
    for (const [status, message] of [
      [401, /rejected the API key/],
      [402, /credits have run out/],
      [403, /not allowed/],
      [408, /too long to load/],
      [429, /Too many/],
      [500, /failed with status 500/],
    ]) {
      const fetchMock = answer(status, { success: false, error: `Bad token ${KEY}` });
      await assert.rejects(scrapeWebsite(SITE), (error) => {
        assert.match(error.message, message);
        assert.ok(!error.message.includes(KEY));
        return true;
      });
      assert.equal(fetchMock.mock.callCount(), 1);
      mock.restoreAll();
    }
  });

  it("explains network failures, timeouts and broken answers", async () => {
    const failWith = (error) => mock.method(globalThis, "fetch", async () => { throw error; });
    failWith(new TypeError("fetch failed"));
    await assert.rejects(scrapeWebsite(SITE), /Could not get an answer/);
    failWith(new DOMException("timed out", "TimeoutError"));
    await assert.rejects(scrapeWebsite(SITE), /took too long to answer/);
    mock.method(globalThis, "fetch", async () => new Response("<html>"));
    await assert.rejects(scrapeWebsite(SITE), /Could not get an answer/);
  });

  it("rejects error pages and empty pages", async () => {
    answer(200, page("Page not found", { statusCode: 404 }));
    await assert.rejects(scrapeWebsite(SITE), /status 404/);
    answer(200, page("![logo](x.png)"));
    await assert.rejects(scrapeWebsite(SITE), /No readable text/);
    answer(200, {});
    await assert.rejects(scrapeWebsite(SITE), /No readable text/);
  });
});
