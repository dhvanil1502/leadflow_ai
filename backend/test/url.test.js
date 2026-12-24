// Pure function tests: no network and no API keys.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  groupDuplicateUrls,
  isSamePage,
  matchesHostname,
  normalizeUrl,
  validateUrl,
} from "../src/utils/url.js";

const rejected = (input, reason) => {
  const result = validateUrl(input);
  assert.equal(result.ok, false, `${String(input)} was accepted`);
  assert.match(result.reason, reason, String(input));
};

describe("validateUrl", () => {
  it("accepts ordinary web addresses", () => {
    for (const url of [
      "https://example.com",
      "http://www.example.co.in/contact?id=5",
      "  HTTPS://Example.COM:443/  ",
      "http://example.com:80/",
    ]) {
      assert.equal(validateUrl(url).ok, true, url);
    }
  });

  it("rejects values that are not text", () => {
    for (const value of [undefined, null, 42, {}, "", "   "]) rejected(value, /not a URL string/);
  });

  it("rejects malformed text", () => {
    for (const url of ["not a url", "example.com", "https://", "https://exa mple.com", "http:example.com"]) {
      rejected(url, /malformed/);
    }
    rejected("https://exam\nple.com", /control characters/);
    rejected(`https://example.com/${"a".repeat(2048)}`, /too long/);
  });

  it("rejects other schemes", () => {
    for (const url of ["ftp://example.com", "file:///etc/passwd", "javascript:alert(1)", "mailto:a@example.com", "data:text/html,x"]) {
      rejected(url, /only http and https/);
    }
  });

  it("rejects embedded logins", () => {
    rejected("https://user:pass@example.com", /username or password/);
    rejected("https://linkedin.com@evil.example.com/", /username or password/);
  });

  it("rejects unusual ports", () => {
    for (const url of ["https://example.com:8080", "http://example.com:22", "https://example.com:3000/x"]) {
      rejected(url, /unusual port/);
    }
  });

  it("rejects every IP address, private or public", () => {
    for (const url of [
      "http://127.0.0.1", "http://10.0.0.5", "http://192.168.1.1", "http://172.16.0.1",
      "http://169.254.169.254/latest/meta-data", "http://0.0.0.0", "http://8.8.8.8",
      "http://[::1]/", "http://[fd00::1]/", "http://[::ffff:127.0.0.1]/",
    ]) {
      rejected(url, /IP addresses/);
    }
  });

  it("rejects disguised IP addresses", () => {
    for (const url of ["http://2130706433", "http://0x7f.1", "http://0177.0.0.1", "http://127.1", "http://127.0.0.1./"]) {
      rejected(url, /IP addresses/);
    }
  });

  it("rejects localhost and local network names", () => {
    for (const url of [
      "http://localhost", "http://LOCALHOST./", "http://app.localhost", "http://printer.local",
      "http://db.internal", "http://router.lan", "http://nas.home.arpa",
    ]) {
      rejected(url, /local network name/);
    }
  });

  it("rejects names that are not public domains", () => {
    for (const url of ["http://intranet", "http://a..com", "http://.example.com"]) {
      rejected(url, /not a public domain/);
    }
  });
});

describe("normalizeUrl", () => {
  it("keeps the original, a cleaned URL and a key separately", () => {
    const original = "HTTP://www.Example.com:80/About/?utm_source=google&id=5#team";
    assert.deepEqual(normalizeUrl(original), {
      originalUrl: original,
      ok: true,
      reason: null,
      cleanedUrl: "http://www.example.com/About/?id=5",
      key: "example.com/About?id=5",
      hostname: "www.example.com",
    });
  });

  it("removes tracking parameters and keeps the rest exactly", () => {
    const { cleanedUrl } = normalizeUrl(
      "https://example.com/s?q=a%20b&UTM_Medium=x&gclid=1&fbclid=2&page=2&ref=home",
    );
    assert.equal(cleanedUrl, "https://example.com/s?q=a%20b&page=2&ref=home");
  });

  it("leaves no stray ? or # behind", () => {
    assert.equal(normalizeUrl("https://example.com/a?utm_source=x#").cleanedUrl, "https://example.com/a");
    assert.equal(normalizeUrl("https://example.com/a?").cleanedUrl, "https://example.com/a");
  });

  it("removes a trailing dot from the hostname", () => {
    assert.equal(normalizeUrl("https://example.com./x").cleanedUrl, "https://example.com/x");
  });

  it("describes a bad URL instead of throwing", () => {
    assert.deepEqual(normalizeUrl("http://localhost"), {
      originalUrl: "http://[redacted]",
      ok: false,
      reason: "local network name",
      cleanedUrl: null,
      key: null,
      hostname: null,
    });
    assert.equal(normalizeUrl(null).ok, false);
  });

  it("produces keys that cannot be fetched by mistake", () => {
    const { key } = normalizeUrl("https://example.com/about");
    assert.equal(normalizeUrl(key).ok, false);
  });

  it("is stable: cleaning a cleaned URL changes nothing", () => {
    const first = normalizeUrl("https://www.example.com/a/?b=1&utm_id=2#c");
    const second = normalizeUrl(first.cleanedUrl);
    assert.equal(second.cleanedUrl, first.cleanedUrl);
    assert.equal(second.key, first.key);
  });
});

describe("isSamePage", () => {
  it("ignores scheme, www, final slash, fragment and tracking", () => {
    assert.ok(isSamePage("http://www.example.com/about/", "https://example.com/about?utm_source=x#top"));
    assert.ok(isSamePage("https://example.com", "https://example.com/"));
  });

  it("keeps different pages apart", () => {
    for (const [a, b] of [
      ["https://example.com/About", "https://example.com/about"],
      ["https://example.com/p?id=1", "https://example.com/p?id=2"],
      ["https://example.com/", "https://shop.example.com/"],
      ["https://example.com/", "https://example.in/"],
    ]) {
      assert.equal(isSamePage(a, b), false, `${a} vs ${b}`);
    }
  });

  it("is false for invalid URLs, even identical ones", () => {
    assert.equal(isSamePage("nonsense", "nonsense"), false);
  });
});

describe("groupDuplicateUrls", () => {
  it("combines duplicates, keeps every original and prefers a seen https URL", () => {
    const { pages, rejected: bad } = groupDuplicateUrls([
      "http://www.example.com/about",
      "https://example.com/about/?utm_source=x",
      "https://example.com/contact",
      "http://127.0.0.1/",
    ]);
    assert.deepEqual(pages, [
      {
        key: "example.com/about",
        cleanedUrl: "https://example.com/about/",
        originalUrls: ["http://www.example.com/about", "https://example.com/about/?utm_source=x"],
      },
      {
        key: "example.com/contact",
        cleanedUrl: "https://example.com/contact",
        originalUrls: ["https://example.com/contact"],
      },
    ]);
    assert.deepEqual(bad, [{ originalUrl: "http://[redacted]", reason: "IP addresses are not allowed" }]);
  });

  it("never invents an https address", () => {
    const { pages } = groupDuplicateUrls(["http://example.com/a", "http://www.example.com/a"]);
    assert.equal(pages[0].cleanedUrl, "http://example.com/a");
  });

  it("copes with input that is not a list", () => {
    assert.deepEqual(groupDuplicateUrls(undefined), { pages: [], rejected: [] });
  });
});

describe("matchesHostname", () => {
  it("matches the domain and its subdomains, ignoring capitals", () => {
    assert.ok(matchesHostname("linkedin.com", "linkedin.com"));
    assert.ok(matchesHostname("IN.LinkedIn.com.", "linkedin.com"));
  });

  it("does not match look-alikes", () => {
    for (const host of ["notjustdial.com", "justdial.com.example.net", "justdial.co", "justdial-india.com"]) {
      assert.equal(matchesHostname(host, "justdial.com"), false, host);
    }
  });

  it("does not let a subdomain entry match its parent", () => {
    assert.equal(matchesHostname("google.com", "sites.google.com"), false);
  });

  it("rejects bare suffixes and non-text", () => {
    assert.equal(matchesHostname("example.com", "com"), false);
    assert.equal(matchesHostname("example.com", ""), false);
    assert.equal(matchesHostname(null, "example.com"), false);
  });
});

// ── Regression tests from the security audit ───

const SECRET = "FAKEPW";

describe("credential redaction", () => {
  const withSecret = [
    `https://bob:${SECRET}@example.com/x?y=1`,
    `https://${SECRET}@example.com`,
    `ftp://bob:${SECRET}@example.com`,
    `https://bob:${SECRET}@localhost`,
    `https://bob:${SECRET}@10.0.0.1`,
    `https://bob:${SECRET}@exa mple.com`,
    `https://bob:pa/ss${SECRET}@example.com`,
    `https://bob:12/${SECRET}@example.com`,
    `https://bob:a@b/${SECRET}@example.com`,
    `https://bob:${SECRET}%40example.com`,
    `https://bob:${SECRET}\uFF20example.com`,
    `https:\\\\bob:${SECRET}@example.com`,
    `https://bob:${SECRET}\n@example.com`,
    `bob:${SECRET}@example.com`,
    `//bob:${SECRET}@example.com`,
    `https://bob:${SECRET}@example.com/${"a".repeat(3000)}`,
  ];

  it("never returns the password, whatever is wrong with the URL", () => {
    for (const input of withSecret) {
      const single = normalizeUrl(input);
      assert.equal(single.ok, false, input.slice(0, 60));
      const everything = JSON.stringify([single, groupDuplicateUrls([input]), validateUrl(input)]);
      assert.ok(!everything.includes(SECRET), `leaked for ${JSON.stringify(input.slice(0, 60))}`);
    }
  });

  it("keeps only the scheme of a URL with a login", () => {
    assert.equal(normalizeUrl(`https://bob:${SECRET}@example.com/x`).originalUrl, "https://[redacted]");
    assert.equal(normalizeUrl(`ftp://bob:${SECRET}@example.com`).originalUrl, "ftp://[redacted]");
    assert.equal(normalizeUrl(`https://bob:pa/ss${SECRET}@example.com`).originalUrl, "https://[redacted]");
  });

  it("leaves a legitimate @ in an accepted URL alone", () => {
    for (const input of ["https://medium.com/@someone", "https://example.com/?email=a%40b.com"]) {
      assert.equal(normalizeUrl(input).originalUrl, input);
    }
  });

  it("returns null for input that is not text", () => {
    for (const input of [undefined, null, 42, {}, [`https://bob:${SECRET}@example.com`]]) {
      assert.equal(normalizeUrl(input).originalUrl, null);
    }
  });
});

const permutations = (list) =>
  list.length <= 1
    ? [list]
    : list.flatMap((item, i) =>
        permutations(list.filter((_, j) => j !== i)).map((rest) => [item, ...rest]),
      );

describe("duplicate selection does not depend on input order", () => {
  it("gives identical output for all 120 orders of five URLs", () => {
    const urls = [
      "http://example.com/about",
      "https://www.example.com/about/",
      "https://example.com/about?utm_source=x",
      "http://www.example.com/about#team",
      "https://example.com/contact",
    ];
    const expected = groupDuplicateUrls(urls);
    assert.equal(expected.pages[0].cleanedUrl, "https://example.com/about");
    assert.equal(expected.pages[0].originalUrls.length, 4);
    for (const order of permutations(urls)) {
      assert.deepEqual(groupDuplicateUrls(order), expected, order.join(" , "));
    }
  });

  it("picks the alphabetically first URL when the schemes are equal", () => {
    for (const order of permutations(["http://www.example.com/a", "http://example.com/a/"])) {
      assert.equal(groupDuplicateUrls(order).pages[0].cleanedUrl, "http://example.com/a/");
    }
  });

  it("lists rejected URLs in the same order too", () => {
    const urls = ["http://localhost", "ftp://example.com", null, "https://example.com"];
    const expected = groupDuplicateUrls(urls);
    for (const order of permutations(urls)) {
      assert.deepEqual(groupDuplicateUrls(order), expected);
    }
  });

  it("keeps separate pages of one domain separate", () => {
    const { pages } = groupDuplicateUrls([
      "https://example.com/contact",
      "https://example.com/",
      "https://www.example.com/about",
      "http://example.com/about/",
      "https://example.com/blog/top-10",
    ]);
    assert.deepEqual(
      pages.map((page) => page.key),
      ["example.com/", "example.com/about", "example.com/blog/top-10", "example.com/contact"],
    );
  });
});

describe("matchesHostname rejects malformed input", () => {
  it("rejects a malformed hostname", () => {
    for (const host of [
      "evil.com/.linkedin.com", "evil.com#.linkedin.com", "evil.com?.linkedin.com",
      "user@in.linkedin.com", "in.linkedin.com:443", "a..linkedin.com", ".linkedin.com",
      "linkedin.com..", "x y.linkedin.com", "*.linkedin.com", "-a.linkedin.com",
      "lin\u212Aedin.com", // Kelvin sign, which lowercases to "k"
    ]) {
      assert.equal(matchesHostname(host, "linkedin.com"), false, host);
    }
  });

  it("rejects a malformed domain", () => {
    for (const domain of [".linkedin.com", "linkedin.com/", "https://linkedin.com", "*.linkedin.com", "a..com"]) {
      assert.equal(matchesHostname("in.linkedin.com", domain), false, domain);
    }
  });

  it("does not treat parts of an IP address as a domain", () => {
    assert.equal(matchesHostname("127.0.0.1", "0.0.1"), false);
  });

  it("does not match a look-alike written with another alphabet", () => {
    const { hostname } = normalizeUrl("https://l\u0456nkedin.com"); // Cyrillic letter
    assert.equal(matchesHostname(hostname, "linkedin.com"), false);
  });
});

describe("public hostname rules", () => {
  it("rejects reserved and private endings", () => {
    for (const host of [
      "server.home", "intra.corp", "x.intranet", "x.test", "x.invalid", "x.example",
      "abc.onion", "1.0.0.127.in-addr.arpa",
    ]) {
      rejected(`http://${host}`, /reserved or private/);
    }
  });

  it("rejects badly formed hostnames", () => {
    const tooLong = `${"a".repeat(60)}.`.repeat(5) + "com";
    for (const host of [
      "*.com", "-a.com", "a-.com", "a'b.com", "a;b.com", "{x}.com", "example.c",
      `${"a".repeat(64)}.com`, tooLong,
    ]) {
      rejected(`http://${host}`, /not a public domain/);
    }
  });

  it("still accepts legitimate business domains", () => {
    for (const host of [
      "home.com", "corp.co.in", "test.in", "onion.co", "example.co.in", "lan.com", "local.co",
      "my-shop.in", "123.com", "3m.com", "abc.technology", "a_b.example.com",
      "b\u00fccher.de", "xn--bcher-kva.de", `${"a".repeat(63)}.com`,
    ]) {
      assert.equal(validateUrl(`https://${host}`).ok, true, host);
    }
  });

  it("sees through characters that the parser removes or converts", () => {
    rejected("http://local\u00ADhost", /local network name/); // soft hyphen
    rejected("http://\uFF4C\uFF4F\uFF43\uFF41\uFF4C\uFF48\uFF4F\uFF53\uFF54", /local network name/);
  });
});

describe("normalization details", () => {
  const clean = (input) => normalizeUrl(input).cleanedUrl;

  it("lowercases the scheme and host but not the path or query", () => {
    assert.equal(clean("HtTpS://ExAmPlE.CoM/Path?Q=AbC"), "https://example.com/Path?Q=AbC");
  });

  it("drops default ports and keeps a crossed-over one", () => {
    assert.equal(clean("http://example.com:80/"), "http://example.com/");
    assert.equal(clean("https://example.com:443/"), "https://example.com/");
    assert.equal(normalizeUrl("http://example.com:443/").key, "example.com:443/");
    assert.equal(isSamePage("http://example.com:443/", "https://example.com/"), false);
  });

  it("resolves dot segments and encodes spaces", () => {
    assert.equal(clean("https://example.com/a/../b/./c d"), "https://example.com/b/c%20d");
  });

  it("keeps repeated and valueless parameters", () => {
    assert.equal(clean("https://example.com/?a=1&&a=2&flag"), "https://example.com/?a=1&a=2&flag");
    assert.equal(clean("https://example.com/?utm_source=1&utm_medium=2"), "https://example.com/");
  });

  it("never returns a cleaned URL that it would then reject", () => {
    // 500 characters in, but over 2048 once percent-encoded
    rejected(`https://example.com/${"\u00e9".repeat(500)}`, /too long/);
  });
});

// ── Rejected URLs keep only the scheme ─────────

describe("rejected URLs never expose a password", () => {
  // Capitals are ignored because the URL parser lowercases hostnames
  const assertHidden = (inputs) => {
    for (const input of inputs) {
      const single = normalizeUrl(input);
      assert.equal(single.ok, false, `accepted: ${input}`);
      const everything = JSON.stringify([single, groupDuplicateUrls([input]), validateUrl(input)]);
      assert.ok(!everything.toUpperCase().includes(SECRET), `leaked for ${JSON.stringify(input)}`);
    }
  };

  it("double and triple percent encoding", () => {
    assertHidden([
      `https://bob:${SECRET}%2540example.com`,
      `https://bob:${SECRET}%252540example.com`,
      `https://${SECRET}%2540example.com`,
      `https://bob%253A${SECRET}%2540example.com`,
    ]);
  });

  it("percent-encoded full-width and small @", () => {
    assertHidden([
      `https://bob:${SECRET}%EF%BC%A0example.com`,
      `https://${SECRET}%EF%BC%A0example.com`,
      `https://bob:${SECRET}%EF%B9%ABexample.com`,
      `https://${SECRET}%25EF%25BC%25A0example.com`,
    ]);
  });

  it("HTML-style @", () => {
    assertHidden([
      `https://bob:${SECRET}&#64;example.com`,
      `https://${SECRET}&#64;example.com`,
      `https://${SECRET}&#x40;example.com`,
      `https://${SECRET}&commat;example.com`,
    ]);
  });

  it("credentials with no usual @ separator", () => {
    assertHidden([
      `https://bob:${SECRET}`,
      `https://bob:${SECRET}.example.com`,
      `https://bob;${SECRET}.example.com`,
      `https://bob=${SECRET}.example.com`,
      `https://bob,${SECRET}.example.com`,
      `https://bob$${SECRET}.example.com`,
      `https://bob|${SECRET}`,
      `https://bob ${SECRET} example.com`,
      `https://bob-${SECRET}`,
    ]);
  });

  it("unusual characters in the credentials", () => {
    assertHidden([
      `https://bob:p!$'()*+,;=${SECRET}@example.com`,
      `https://bob:${SECRET} x@example.com`,
      `https://bob:${SECRET}\u00e9\u{1F511}@example.com`,
      `https://bob:a@b@${SECRET}@localhost`,
      `https://bob:a@${SECRET}/x@example.com`,
      `https://bob:a@b.${SECRET}/x@example.com`,
      `https://bob:1234/${SECRET}@example.com`,
      `https://${SECRET}/x@example.com`,
      `https://${SECRET}?x@example.com`,
      `https://${SECRET}#x@example.com`,
      `https://${SECRET}\\@example.com`,
    ]);
  });

  it("secrets in the port, path, query or # part", () => {
    assertHidden([
      `ftp://files.example.com/?password=${SECRET}`,
      `http://localhost/?token=${SECRET}`,
      `http://localhost/reset/${SECRET}`,
      `http://localhost/#access_token=${SECRET}`,
      `http://10.0.0.1/?api_key=${SECRET}`,
      `https://x.test/a?secret=${SECRET}`,
      `https://example.com:8080/?api_key=${SECRET}`,
      `https://bob:x@example.com/?password=${SECRET}`,
    ]);
  });

  it("secrets used as the hostname", () => {
    assertHidden([
      `https://${SECRET}.com:8080`,
      `https://www.${SECRET}.co.in:22/about`,
      `https://shop.${SECRET}.in:3000`,
      `ftp://${SECRET}.com`,
      `https://bob:x@${SECRET}.com`,
      `https://${SECRET}.local`,
      `http://${SECRET}.test/a`,
      `https://${SECRET}`,
      `https://${SECRET}..com`,
      `https://${SECRET}.com/\na`,
      `https://${SECRET}.com/${"a".repeat(2048)}`,
    ]);
  });

  it("malformed URLs and other schemes", () => {
    assertHidden([
      `https://exa mple.com/?token=${SECRET}`,
      `https://[${SECRET}`,
      `https://bob:${SECRET}@[::1`,
      `http:${SECRET}`,
      `%${SECRET}`,
      `not a url ${SECRET}`,
      `${SECRET}://example.com`,
      `${SECRET}:abc`,
      `foo://bob%3A${SECRET}%40example.com`,
      `javascript:alert("${SECRET}")`,
      `mailto:bob:${SECRET}@example.com`,
      `data:text/plain,${SECRET}`,
    ]);
  });
});

describe("what a rejected URL does keep", () => {
  const kept = (input) => normalizeUrl(input).originalUrl;

  it("keeps the scheme only", () => {
    for (const [input, expected] of [
      ["https://example.co.in:8443/x?a=1#b", "https://[redacted]"],
      ["  HTTP://LocalHost/admin", "http://[redacted]"],
      ["FTP://files.example.com/a/b", "ftp://[redacted]"],
      ["https://bob:pw@intranet", "https://[redacted]"],
      ["http://[::1]/admin", "http://[redacted]"],
      ["https://exa mple.com", "https://[redacted]"],
    ]) {
      assert.equal(kept(input), expected, input);
    }
  });

  it("keeps nothing unless the text clearly starts with http, https or ftp", () => {
    for (const input of [
      "gopher://example.com", "http:example.com", "//example.com", "https:\\\\example.com",
      "example.com", "not a url", "",
    ]) {
      assert.equal(kept(input), "[redacted]", input);
    }
  });

  it("still says why, and returns nothing else", () => {
    assert.deepEqual(normalizeUrl("https://example.com:8080"), {
      originalUrl: "https://[redacted]",
      ok: false,
      reason: "unusual port",
      cleanedUrl: null,
      key: null,
      hostname: null,
    });
  });
});

describe("accepted Indian business URLs are untouched", () => {
  it("keeps the input and cleans it as before", () => {
    for (const ending of ["in", "co.in", "com.in", "net.in", "org.in", "firm.in", "gen.in", "ind.in", "ac.in"]) {
      const input = `https://www.example.${ending}/Contact/?id=5`;
      const result = normalizeUrl(input);
      assert.equal(result.ok, true, input);
      assert.equal(result.originalUrl, input);
      assert.equal(result.cleanedUrl, input);
      assert.equal(result.key, `example.${ending}/Contact?id=5`);
    }
  });
});

// ── Gaps found in the final review ─────────────

describe("queries and tracking parameters", () => {
  it("keeps a query that itself starts with ?", () => {
    for (const [input, expected] of [
      ["https://example.com/??a=1", "https://example.com/??a=1"],
      ["https://example.com/??a=1&utm_source=x", "https://example.com/??a=1"],
      ["https://example.com/?utm_source=x&?a=1", "https://example.com/??a=1"],
      ["https://example.com/??", "https://example.com/??"],
    ]) {
      assert.equal(normalizeUrl(input).cleanedUrl, expected, input);
    }
    assert.equal(isSamePage("https://example.com/??a=1", "https://example.com/?a=1"), false);
  });

  it("removes every listed tracking parameter", () => {
    for (const name of [
      "utm_source", "gclid", "dclid", "fbclid", "msclkid", "yclid", "igshid", "mc_cid", "mc_eid",
    ]) {
      assert.equal(normalizeUrl(`https://example.com/?${name}=1`).cleanedUrl, "https://example.com/", name);
    }
  });

  it("keeps parameters with similar names", () => {
    for (const name of ["utmost", "utm", "my_utm_source", "gclid2", "mc_id"]) {
      const input = `https://example.com/?${name}=1`;
      assert.equal(normalizeUrl(input).cleanedUrl, input);
    }
  });

  it("changes nothing when a cleaned URL is cleaned again", () => {
    for (const input of [
      "HTTP://WWW.Example.co.in.:80/a/../b//?utm_id=1&x=%20&&y#z",
      "https://example.com/??a=1",
      "https://example.com/??gclid=1",
      "https://example.com/???",
      "https://example.com:80/c d?q='\u00e9'",
      "https://\u0909\u0926\u093e\u0939\u0930\u0923.\u092d\u093e\u0930\u0924/\u0938\u0902\u092a\u0930\u094d\u0915",
    ]) {
      const once = normalizeUrl(input);
      const twice = normalizeUrl(once.cleanedUrl);
      assert.equal(once.ok, true, input);
      assert.equal(twice.cleanedUrl, once.cleanedUrl, input);
      assert.equal(twice.key, once.key, input);
    }
  });
});

describe("remaining limits and hostnames", () => {
  it("rejects a login that has only a password", () => {
    rejected(`https://:${SECRET}@example.com`, /username or password/);
  });

  it("accepts Hindi and Tamil domain names", () => {
    for (const host of [
      "\u0909\u0926\u093e\u0939\u0930\u0923.\u092d\u093e\u0930\u0924",
      "\u0b8e\u0b9f\u0bc1\u0ba4\u0bcd\u0ba4\u0bc1.\u0b87\u0ba8\u0bcd\u0ba4\u0bbf\u0baf\u0bbe",
    ]) {
      const result = normalizeUrl(`https://www.${host}/`);
      assert.equal(result.ok, true, host);
      assert.match(result.hostname, /^www\.xn--[a-z0-9-]+\.xn--[a-z0-9-]+$/);
      assert.ok(isSamePage(`https://www.${host}/`, `http://${host}`), host);
    }
  });

  it("does not shorten a site that is actually named www", () => {
    assert.equal(normalizeUrl("https://www.in/").key, "www.in/");
  });

  it("orders rejected URLs by reason when they look alike", () => {
    const urls = ["https://example.com:22", "https://localhost", "https://10.0.0.1"];
    for (const order of permutations(urls)) {
      assert.deepEqual(groupDuplicateUrls(order).rejected, [
        { originalUrl: "https://[redacted]", reason: "IP addresses are not allowed" },
        { originalUrl: "https://[redacted]", reason: "local network name" },
        { originalUrl: "https://[redacted]", reason: "unusual port" },
      ]);
    }
  });

  it("allows exactly 2048 characters", () => {
    const base = "https://example.com/";
    assert.equal(validateUrl(base + "a".repeat(2048 - base.length)).ok, true);
    rejected(base + "a".repeat(2049 - base.length), /too long/);
  });

  it("rejects the DEL character", () => {
    rejected("https://example.com/a\u007fb", /control characters/);
  });

  it("rejects .localdomain", () => {
    rejected("http://nas.localdomain", /local network name/);
  });

  it("accepts port 80 on https", () => {
    assert.equal(normalizeUrl("https://example.com:80/").cleanedUrl, "https://example.com:80/");
  });

  it("ignores repeated final slashes when comparing pages", () => {
    assert.ok(isSamePage("https://example.com/a//", "https://example.com/a"));
  });
});
