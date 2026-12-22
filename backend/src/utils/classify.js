// Decides what kind of page a search result is, so we only crawl company websites.
//   website - probably a company's own site: crawl it
//   list    - a directory, "top 10" page or article about many companies
//   social  - a social media page
//   ignore  - not useful, or not a safe URL
import { matchesHostname, normalizeUrl } from "./url.js";

const SOCIAL_SITES = [
  "linkedin.com", "facebook.com", "instagram.com", "twitter.com", "x.com", "youtube.com",
];
const LIST_SITES = [
  "justdial.com", "indiamart.com", "tradeindia.com", "exportersindia.com", "sulekha.com",
  "goodfirms.co", "clutch.co", "yelp.com", "crunchbase.com", "zaubacorp.com",
  "bizgrowthup.com", "udyojak.org", "nagdevistreet.com", "nears.me", "ibphub.com",
];
const IGNORED_SITES = [
  "wikipedia.org", "quora.com", "reddit.com", "naukri.com", "indeed.com", "glassdoor.co.in",
  "glassdoor.com", "ambitionbox.com",
];

// Files such as brochures, not web pages
const DOCUMENT = /\.(pdf|docx?|xlsx?|pptx?)$/i;
// Sections of a site that hold articles or listings
const LIST_PATH = /\/(blogs?|articles?|news|directory)(\/|$)/i;
// "Top 10 ...", "10 Best ...", "List of ..." or "... Companies in ...".
// Plural only: "Best Logistics Company in Pune" is a company describing itself.
const LIST_TITLE = /\b(top|best) \d+|\b\d+ (top|best)\b|\blist of\b|\b(companies|firms|agencies) in\b/i;

/**
 * @param {string} url    the address of the search result
 * @param {string} title  its title
 * @returns {"website" | "list" | "social" | "ignore"}
 */
export function classifyPage(url, title = "") {
  const { ok, hostname, cleanedUrl } = normalizeUrl(url);
  if (!ok) return "ignore";

  const isOneOf = (sites) => sites.some((site) => matchesHostname(hostname, site));
  const path = new URL(cleanedUrl).pathname;

  if (isOneOf(IGNORED_SITES) || DOCUMENT.test(path)) return "ignore";
  if (isOneOf(SOCIAL_SITES)) return "social";
  if (isOneOf(LIST_SITES) || LIST_PATH.test(path) || LIST_TITLE.test(title)) return "list";
  return "website";
}
