// Reads one web page using the Firecrawl API.
// Firecrawl opens the page on its own servers and sends us back the text.
import { normalizeUrl } from "../utils/url.js";

const FIRECRAWL_URL = "https://api.firecrawl.dev/v2/scrape";
const PAGE_TIMEOUT_MS = 30_000; // how long Firecrawl may spend on the page
const REQUEST_TIMEOUT_MS = 40_000; // how long we wait for Firecrawl

// What each error status from Firecrawl means
const ERROR_MESSAGES = {
  401: "Firecrawl rejected the API key",
  402: "Firecrawl credits have run out",
  403: "Firecrawl is not allowed to read this website",
  408: "The website took too long to load",
  429: "Too many Firecrawl requests, try again in a minute",
};

/**
 * Read one page of a company website. Uses one request and never retries.
 *
 * @param {string} url
 * @returns {Promise<{ url: string, title: string, text: string }>}
 * @throws {Error} with a short message that is safe to show or log
 */
export async function scrapeWebsite(url) {
  const { ok, reason, cleanedUrl } = normalizeUrl(url);
  if (!ok) throw new Error(`Invalid website URL: ${reason}`);

  const apiKey = process.env.FIRECRAWL_API_KEY?.trim();
  if (!apiKey) throw new Error("FIRECRAWL_API_KEY is not set");

  let response;
  let body;
  try {
    response = await fetch(FIRECRAWL_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        url: cleanedUrl,
        formats: ["markdown"],
        onlyMainContent: false, // phone and email are often in the header or footer
        timeout: PAGE_TIMEOUT_MS,
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (response.ok) body = await response.json();
  } catch (error) {
    throw new Error(
      error.name === "TimeoutError" ? "Firecrawl took too long to answer" : "Could not get an answer from Firecrawl",
    );
  }

  if (!response.ok) {
    throw new Error(ERROR_MESSAGES[response.status] ?? `Firecrawl failed with status ${response.status}`);
  }

  const { markdown, metadata } = body?.data ?? {};
  // Firecrawl can succeed at reading a page that is itself an error page
  if (metadata?.statusCode >= 400) {
    throw new Error(`The website answered with an error (status ${metadata.statusCode})`);
  }
  const text = toPlainText(markdown ?? "");
  if (!text) throw new Error("No readable text was found on the page");

  return { url: cleanedUrl, title: String(metadata?.title ?? "").trim(), text };
}

// Firecrawl sends Markdown: images look like ![logo](address) and links like
// [Contact](address). Keep the words and drop the addresses, except for email
// and phone links, where the address is the useful part.
function toPlainText(markdown) {
  return markdown
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\((?:mailto:|tel:)([^)]*)\)/g, "$1 $2")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\n\s*\n+/g, "\n\n")
    .trim();
}
