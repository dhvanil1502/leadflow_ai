// URL helpers: validate, clean, compare and match hostnames.
// Pure functions: no network requests, no DNS lookups, no logging, no throwing.
//
// Three different values describe one URL:
//   originalUrl - what we received (a record only). For a rejected URL, only
//                 its scheme, as "https://[redacted]", or "[redacted]"
//   cleanedUrl  - the address to fetch
//   key         - only for spotting duplicates; never fetch it
//
// SECURITY: passing these checks means a URL LOOKS public. It does not make it
// safe to fetch. Before our own code fetches anything, it must also:
//   1. resolve the name and refuse private or reserved addresses
//   2. connect to the address it checked (DNS can change in between)
//   3. follow redirects manually, repeating every check, with a hop limit
//   4. limit time, response size and content types
//   5. send no cookies or credentials, rate limit and respect robots.txt
// Secrets in an ACCEPTED URL (?api_key=...) are NOT removed. Do not log URLs.
import { isIP } from "node:net";

const MAX_URL_LENGTH = 2048;
const ALLOWED_PORTS = new Set(["", "80", "443"]); // "" = the scheme's default

// These names, and anything under them, point inside a private network
const LOCAL_SUFFIXES = ["localhost", "local", "localdomain", "internal", "lan", "home.arpa"];
// No public business site can end in these
const RESERVED_ENDINGS = new Set([
  "home", "corp", "intranet", "test", "invalid", "example", "onion", "arpa",
]);

// One part between dots: 1-63 characters, no hyphen at either end
const LABEL = /^[a-z0-9_]([a-z0-9_-]{0,61}[a-z0-9_])?$/i;
// The last part: letters only, or the "xn--" form of a non-English ending
const TOP_LABEL = /^([a-z]{2,63}|xn--[a-z0-9-]{2,59})$/i;
// The only part of a rejected URL that is ever repeated back
const REPORTABLE_SCHEME = /^(https?|ftp):\/\//i;

// Parameters that only track where a visitor came from (plus anything "utm_")
const TRACKING_PARAMS = new Set([
  "gclid", "dclid", "fbclid", "msclkid", "yclid", "igshid", "mc_cid", "mc_eid",
]);

/**
 * Check whether a value is a web address we are willing to fetch.
 *
 * @param {unknown} input  anything; only text can pass
 * @returns {{ ok: true, url: URL } | { ok: false, reason: string }}
 *   `reason` is a fixed sentence that never repeats the input.
 */
export function validateUrl(input) {
  if (typeof input !== "string" || !input.trim()) return reject("not a URL string");

  const text = input.trim();
  if (text.length > MAX_URL_LENGTH) return reject("URL is too long");
  // The URL parser silently deletes tabs and newlines, so refuse them first
  if (/[\u0000-\u001f\u007f]/.test(text)) return reject("contains control characters");
  if (!URL.canParse(text)) return reject("malformed URL");

  const url = new URL(text);
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return reject("only http and https are allowed");
  }
  // The parser also accepts oddities such as "http:example.com"
  if (!/^https?:\/\//i.test(text)) return reject("malformed URL");
  if (url.username || url.password) return reject("contains a username or password");
  if (!ALLOWED_PORTS.has(url.port)) return reject("unusual port");

  // "localhost." and "localhost" are the same machine
  const hostname = stripTrailingDot(url.hostname);
  const problem = findHostnameProblem(hostname);
  if (problem) return reject(problem);

  url.hostname = hostname;
  // Encoding can make a URL much longer than the text we were given
  if (url.href.length > MAX_URL_LENGTH) return reject("URL is too long");
  return { ok: true, url };
}

/**
 * Describe one URL with all three values.
 *
 * @param {unknown} input  anything
 * @returns {{ originalUrl: string|null, ok: boolean, reason: string|null,
 *             cleanedUrl: string|null, key: string|null, hostname: string|null }}
 *   When `ok` is false, `reason` says why and the last three are null.
 *   `originalUrl` is then "http://[redacted]", "https://[redacted]",
 *   "ftp://[redacted]" or "[redacted]", or null for non-text.
 */
export function normalizeUrl(input) {
  const result = validateUrl(input);
  if (!result.ok) {
    return {
      originalUrl: redactRejected(input),
      ok: false,
      reason: result.reason,
      cleanedUrl: null,
      key: null,
      hostname: null,
    };
  }

  const { url } = result;
  url.hash = ""; // "#section" points inside the same page
  url.search = removeTrackingParams(url.search);

  return {
    originalUrl: input, // an accepted URL cannot contain a login
    ok: true,
    reason: null,
    cleanedUrl: url.href,
    key: buildKey(url),
    hostname: url.hostname,
  };
}

/**
 * Check whether two addresses are treated as the same page.
 *
 * @param {unknown} first
 * @param {unknown} second
 * @returns {boolean} false whenever either one is not a valid URL
 */
export function isSamePage(first, second) {
  const a = normalizeUrl(first);
  const b = normalizeUrl(second);
  return a.ok && b.ok && a.key === b.key;
}

/**
 * Combine URLs that point to the same page. The result is sorted, so the same
 * URLs give the same output in any order.
 *
 * @param {unknown[]} urls  anything that is not a list is treated as empty
 * @returns {{
 *   pages: Array<{ key: string, cleanedUrl: string, originalUrls: string[] }>,
 *   rejected: Array<{ originalUrl: string|null, reason: string }>
 * }}
 *   `cleanedUrl` is an https address if one was seen (never invented),
 *   otherwise the alphabetically first.
 */
export function groupDuplicateUrls(urls) {
  const pages = new Map();
  const rejected = [];

  for (const input of Array.isArray(urls) ? urls : []) {
    const { originalUrl, ok, reason, cleanedUrl, key } = normalizeUrl(input);
    if (!ok) {
      rejected.push({ originalUrl, reason });
      continue;
    }
    const page = pages.get(key);
    if (!page) {
      pages.set(key, { key, cleanedUrl, originalUrls: [originalUrl] });
      continue;
    }
    page.originalUrls.push(originalUrl);
    page.cleanedUrl = preferredUrl(page.cleanedUrl, cleanedUrl);
  }

  for (const page of pages.values()) page.originalUrls.sort();

  return {
    pages: [...pages.values()].sort((a, b) => compareText(a.key, b.key)),
    rejected: rejected.sort((a, b) =>
      compareText(`${a.originalUrl} ${a.reason}`, `${b.originalUrl} ${b.reason}`),
    ),
  };
}

/**
 * Check whether a hostname is the given domain, or a subdomain of it.
 *
 * @param {unknown} hostname  a hostname such as "in.linkedin.com", not a URL
 * @param {unknown} domain    a domain such as "linkedin.com". Pass a real
 *   organisation's domain: a shared ending such as "co.in" matches everyone.
 * @returns {boolean} false if either value is not a well-formed hostname
 */
export function matchesHostname(hostname, domain) {
  const host = toHostname(hostname);
  const target = toHostname(domain);
  return host !== null && target !== null && matchesSuffix(host, target);
}

// ── internal helpers ───────────────────────────

function reject(reason) {
  return { ok: false, reason };
}

// Returns why a hostname is unacceptable, or null if it is fine.
// The URL parser has already lowercased it and turned disguised IPv4 forms such
// as 2130706433 or 0x7f.1 into the normal 127.0.0.1 form.
function findHostnameProblem(hostname) {
  // IPv6 hostnames arrive in [brackets]
  if (isIP(hostname.replace(/^\[|\]$/g, ""))) return "IP addresses are not allowed";
  if (LOCAL_SUFFIXES.some((suffix) => matchesSuffix(hostname, suffix))) {
    return "local network name";
  }
  if (!isDomainName(hostname)) return "not a public domain name";
  if (RESERVED_ENDINGS.has(hostname.split(".").at(-1))) {
    return "reserved or private domain ending";
  }
  return null;
}

// At least two well-formed parts, such as "example.com"
function isDomainName(name) {
  const labels = name.split(".");
  return (
    name.length <= 253 &&
    labels.length >= 2 &&
    labels.every((label) => LABEL.test(label)) &&
    TOP_LABEL.test(labels.at(-1))
  );
}

// Check BEFORE lowercasing: some non-English characters lowercase to English ones
function toHostname(value) {
  if (typeof value !== "string") return null;
  const name = stripTrailingDot(value.trim());
  return isDomainName(name) ? name.toLowerCase() : null;
}

// For a value we are NOT going to accept, keep only the scheme. A password or
// token can end up in any other part, the hostname included, and it cannot be
// told apart from ordinary text. Nothing else from the input is copied.
function redactRejected(input) {
  if (typeof input !== "string") return null;

  const scheme = REPORTABLE_SCHEME.exec(input.trim())?.[1];
  return scheme ? `${scheme.toLowerCase()}://[redacted]` : "[redacted]";
}

// https beats http; otherwise the alphabetically first wins
function preferredUrl(a, b) {
  const aIsSecure = a.startsWith("https:");
  if (aIsSecure !== b.startsWith("https:")) return aIsSecure ? a : b;
  return compareText(a, b) <= 0 ? a : b;
}

// Plain character order, the same on every computer (unlike localeCompare)
function compareText(a, b) {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

function stripTrailingDot(hostname) {
  return hostname.replace(/\.$/, "");
}

function matchesSuffix(host, suffix) {
  return host === suffix || host.endsWith(`.${suffix}`);
}

// Works on the raw text so the other parameters keep their exact encoding and order
function removeTrackingParams(search) {
  const kept = search
    .slice(1)
    .split("&")
    .filter((pair) => {
      const name = pair.split("=")[0].toLowerCase();
      return pair && !name.startsWith("utm_") && !TRACKING_PARAMS.has(name);
    })
    .join("&");
  // Assigning to url.search drops one leading "?", so add ours back. Otherwise
  // it would drop one that belongs to the query, as in "/??a=1".
  return kept && `?${kept}`;
}

// No scheme, no "www.", no final slash. The path keeps its capital letters.
function buildKey(url) {
  const host = url.hostname.replace(/^www\.(?=[^.]+\.)/, "");
  const port = url.port ? `:${url.port}` : "";
  const path = url.pathname.replace(/\/+$/, "") || "/";
  return `${host}${port}${path}${url.search}`;
}
