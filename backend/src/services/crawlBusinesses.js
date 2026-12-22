// The complete web crawler: search, choose company websites, read them and
// extract their business details.
import { scrapeWebsite } from "../integrations/crawler.js";
import { searchWeb } from "../integrations/tavily.js";
import { classifyPage } from "../utils/classify.js";
import { extractBusinessInfo } from "../utils/extract.js";
import { normalizeUrl } from "../utils/url.js";

// Every website costs a Firecrawl request, so this limits the cost of one call
const MAX_WEBSITES = 5;

/**
 * Find businesses of one kind in one place.
 * Uses 1 Tavily search and at most 5 Firecrawl requests.
 *
 * @param {string} industry  e.g. "logistics"
 * @param {string} location  e.g. "Pune"
 * @returns {Promise<Array<{ website: string, companyName: string|null,
 *   emails: string[], phones: string[], address: string|null }>>}
 *   an empty list if the search finds no company websites
 * @throws {Error} if the input is empty, the search fails, or no website can be read
 */
export async function crawlBusinesses(industry, location) {
  if (!isFilledText(industry)) throw new Error("Industry is required");
  if (!isFilledText(location)) throw new Error("Location is required");

  // Companies write "About us" and "Our services" on their own websites
  const query = `${industry.trim()} services ${location.trim()} about us our services`;
  const { results } = await searchWeb(query, { country: "india" });
  const websites = chooseWebsites(results);

  const businesses = [];
  let lastProblem = "";
  // One website at a time: simple, and within Firecrawl's limits
  for (const { hostname, url } of websites) {
    try {
      const page = await scrapeWebsite(url);
      businesses.push(extractBusinessInfo(page));
    } catch (error) {
      // One broken website should not stop the others.
      // Show only the site name: a full URL can contain private values.
      lastProblem = error.message;
      console.warn(`Skipped ${hostname}: ${lastProblem}`);
    }
  }

  // Without this, a wrong API key would look like "no businesses found"
  if (websites.length > 0 && businesses.length === 0) {
    throw new Error(`None of the ${websites.length} websites could be read. Last problem: ${lastProblem}`);
  }
  return businesses;
}

function isFilledText(value) {
  return typeof value === "string" && value.trim() !== "";
}

// Keep company websites only, one page from each, best search results first
function chooseWebsites(results) {
  const websites = new Map(); // site name -> page to read

  for (const { url, title } of results) {
    if (classifyPage(url, title) !== "website") continue;
    const hostname = normalizeUrl(url).hostname.replace(/^www\./, "");
    if (!websites.has(hostname)) websites.set(hostname, { hostname, url });
  }
  return [...websites.values()].slice(0, MAX_WEBSITES);
}
