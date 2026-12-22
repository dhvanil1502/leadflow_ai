// No test here contacts Tavily or uses a real key.
// The HTTP tests run the real SDK against a local stand-in server.
import { after, before, describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import axios from "axios"; // the HTTP library inside the Tavily SDK
import { searchWeb } from "../src/integrations/tavily.js";

const FAKE_KEY = "tvly-fake-test-key";

const okBody = {
  response_time: 0.1,
  images: [],
  usage: { credits: 1 },
  results: [
    { title: " Good ", url: "https://example.com/a", content: "text", score: 0.9 },
    { title: "Script", url: "javascript:alert(1)", content: "bad", score: 0.8 },
    { title: "Broken", url: "not a url", content: "bad", score: 0.7 },
  ],
};

const fakeClient = (search) => ({ client: { search }, apiKey: FAKE_KEY });
const rejectsWith = (promise, code) =>
  assert.rejects(promise, { name: "TavilySearchError", code });

describe("input checks (no request is made)", () => {
  let calls = 0;
  const options = fakeClient(async () => {
    calls += 1;
    return okBody;
  });

  it("rejects an empty or non-text query", async () => {
    await rejectsWith(searchWeb("   ", options), "INVALID_INPUT");
    await rejectsWith(searchWeb(undefined, options), "INVALID_INPUT");
  });

  it("rejects a result limit outside 1-20", async () => {
    for (const maxResults of [0, 21, 2.5]) {
      await rejectsWith(searchWeb("q", { ...options, maxResults }), "INVALID_INPUT");
    }
  });

  it("rejects a non-positive timeout", async () => {
    await rejectsWith(searchWeb("q", { ...options, timeoutSeconds: 0 }), "INVALID_INPUT");
  });

  it("rejects a missing key instead of using keyless mode", async () => {
    await rejectsWith(searchWeb("q", { apiKey: "" }), "MISSING_API_KEY");
  });

  it("treats a spaces-only key as missing", async () => {
    // The closed local port guarantees nothing can reach Tavily if this check breaks
    await rejectsWith(
      searchWeb("q", { apiKey: "   ", apiBaseURL: "http://127.0.0.1:1" }),
      "MISSING_API_KEY",
    );
  });

  it("made no calls for any of the above", () => assert.equal(calls, 0));
});

describe("results", () => {
  it("trims text, drops unsafe or broken URLs and reports credits", async () => {
    const out = await searchWeb("  q  ", fakeClient(async () => okBody));
    assert.deepEqual(out, {
      query: "q",
      results: [{ title: "Good", url: "https://example.com/a", snippet: "text", score: 0.9 }],
      creditsUsed: 1,
    });
  });

  it("accepts an empty result list", async () => {
    const out = await searchWeb("q", fakeClient(async () => ({ results: [] })));
    assert.deepEqual(out.results, []);
    assert.equal(out.creditsUsed, null);
  });

  it("rejects a response with no result list", async () => {
    await rejectsWith(searchWeb("q", fakeClient(async () => ({}))), "BAD_RESPONSE");
  });

  it("redacts a key that straddles the 300-character cut", async () => {
    // Regression: cutting before redacting left the first half of the key behind
    const message = "x".repeat(285) + FAKE_KEY; // characters 286-303
    const error = await searchWeb("q", fakeClient(async () => {
      throw new Error(message);
    })).catch((e) => e);

    assert.ok(!error.message.includes(FAKE_KEY.slice(0, 8)), "part of the key leaked");
    assert.ok(error.message.includes("[redacted]"));
    assert.ok(error.message.length <= "Tavily search failed: ".length + 300);
  });

  it("enforces a deadline if the SDK never answers", async () => {
    const hang = fakeClient(() => new Promise(() => {}));
    await rejectsWith(searchWeb("q", { ...hang, timeoutSeconds: 0.05 }), "TIMEOUT");
  });
});

describe("real SDK against a local server", () => {
  let server;
  let apiBaseURL;
  let reply;
  let received;

  before(async () => {
    server = http.createServer((req, res) => {
      let body = "";
      req.on("data", (chunk) => (body += chunk));
      req.on("end", () => {
        received.push({ path: req.url, auth: req.headers.authorization, body: JSON.parse(body) });
        if (reply === "hang") return;
        res.writeHead(reply.status, { "Content-Type": "application/json" });
        res.end(JSON.stringify(reply.body));
      });
    });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    apiBaseURL = `http://127.0.0.1:${server.address().port}`;
  });

  after(() => {
    server.closeAllConnections();
    server.close();
  });

  const call = (next, extra) => {
    reply = next;
    received = [];
    return searchWeb("q", { apiKey: FAKE_KEY, apiBaseURL, ...extra });
  };

  it("sends one basic search with the key and limits", async () => {
    await call({ status: 200, body: okBody }, { maxResults: 5, country: "india" });
    assert.equal(received.length, 1);
    assert.equal(received[0].path, "/search");
    assert.equal(received[0].auth, `Bearer ${FAKE_KEY}`);
    const { query, search_depth, max_results, include_usage, country } = received[0].body;
    assert.deepEqual(
      { query, search_depth, max_results, include_usage, country },
      { query: "q", search_depth: "basic", max_results: 5, include_usage: true, country: "india" },
    );
  });

  for (const [status, code] of [
    [400, "BAD_REQUEST"],
    [401, "INVALID_API_KEY"],
    [403, "INVALID_API_KEY"],
    [429, "RATE_LIMITED"],
    [432, "QUOTA_EXCEEDED"],
    [433, "QUOTA_EXCEEDED"],
    [500, "SERVER_ERROR"],
  ]) {
    it(`maps HTTP ${status} to ${code} without retrying`, async () => {
      await rejectsWith(call({ status, body: { detail: { error: "nope" } } }), code);
      assert.equal(received.length, 1);
    });
  }

  it("never puts the key in an error, even if the server echoes it", async () => {
    const error = await call({ status: 401, body: { detail: { error: `bad key ${FAKE_KEY}` } } }).catch((e) => e);
    const printed = `${error.message}\n${error.stack}\n${JSON.stringify(error)}`;
    assert.ok(!printed.includes(FAKE_KEY));
    assert.equal(error.cause, undefined);
  });

  it("trims the key before sending it, and still redacts it", async () => {
    const reply401 = { status: 401, body: { detail: { error: `bad key ${FAKE_KEY}` } } };
    const error = await call(reply401, { apiKey: `  ${FAKE_KEY} \t` }).catch((e) => e);
    assert.equal(received[0].auth, `Bearer ${FAKE_KEY}`);
    assert.equal(error.code, "INVALID_API_KEY");
    assert.ok(!error.message.includes(FAKE_KEY));
  });

  it("times out when the server does not respond", async () => {
    await rejectsWith(call("hang", { timeoutSeconds: 0.2 }), "TIMEOUT");
  });

  it("reports an unreachable server as NETWORK", async () => {
    await rejectsWith(searchWeb("q", { apiKey: FAKE_KEY, apiBaseURL: "http://127.0.0.1:1" }), "NETWORK");
  });
});

describe("null options", () => {
  // With no options the real Tavily address is used, so HTTP is intercepted.
  // The dead local proxy is a second barrier against any live request.
  const names = ["TAVILY_API_KEY", "TAVILY_HTTP_PROXY", "TAVILY_HTTPS_PROXY"];
  let saved;
  let request;

  before(() => {
    saved = names.map((name) => [name, process.env[name]]);
    process.env.TAVILY_API_KEY = `  ${FAKE_KEY}  `;
    process.env.TAVILY_HTTP_PROXY = "http://127.0.0.1:1";
    process.env.TAVILY_HTTPS_PROXY = "http://127.0.0.1:1";
    request = mock.method(axios, "request", async () => ({ data: okBody }));
  });

  after(() => {
    request.mock.restore();
    for (const [name, value] of saved) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  });

  it("uses the defaults and the key from the environment", async () => {
    const out = await searchWeb("q", null);
    assert.equal(out.results.length, 1);
    assert.equal(request.mock.callCount(), 1);
    const sent = request.mock.calls[0].arguments[0];
    assert.equal(sent.headers.Authorization, `Bearer ${FAKE_KEY}`);
    assert.equal(sent.data.max_results, 10);
    assert.equal(sent.data.search_depth, "basic");
    assert.equal(sent.timeout, 15_000);
  });
});
