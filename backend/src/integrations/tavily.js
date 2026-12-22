// Thin wrapper around the Tavily Search API.
// This is the only file that talks to the Tavily SDK.
import { tavily } from "@tavily/core";

const DEFAULT_TIMEOUT_SECONDS = 15;
const DEFAULT_MAX_RESULTS = 10;
const MAX_RESULTS_LIMIT = 20; // Tavily's maximum
const MAX_SNIPPET_LENGTH = 1000;

export class TavilySearchError extends Error {
  constructor(code, message, status) {
    super(message);
    this.name = "TavilySearchError";
    this.code = code;
    this.status = status;
  }
}

/**
 * Run one web search. Makes at most one API request (no retries).
 *
 * @param {string} query
 * @param {object} [options]
 * @param {number} [options.maxResults]      1-20, default 10
 * @param {number} [options.timeoutSeconds]  default 15
 * @param {string} [options.country]         boosts results from a country, e.g. "india"
 * @param {string} [options.apiKey]          defaults to TAVILY_API_KEY
 * @param {string} [options.apiBaseURL]      override, used by tests
 * @param {object} [options.client]          override, used by tests
 * @returns {Promise<{query: string, results: Array<{title: string, url: string, snippet: string, score: number}>, creditsUsed: number|null}>}
 */
export async function searchWeb(query, options) {
  const {
    maxResults = DEFAULT_MAX_RESULTS,
    timeoutSeconds = DEFAULT_TIMEOUT_SECONDS,
    country,
    apiKey: rawApiKey = process.env.TAVILY_API_KEY,
    apiBaseURL,
    client,
  } = options ?? {}; // a default parameter would not cover null
  const apiKey = rawApiKey?.trim();

  // Validate before spending a request
  const cleanQuery = typeof query === "string" ? query.trim() : "";
  if (!cleanQuery) {
    throw new TavilySearchError("INVALID_INPUT", "Search query must be a non-empty string");
  }
  if (!Number.isInteger(maxResults) || maxResults < 1 || maxResults > MAX_RESULTS_LIMIT) {
    throw new TavilySearchError("INVALID_INPUT", `maxResults must be a whole number from 1 to ${MAX_RESULTS_LIMIT}`);
  }
  if (!Number.isFinite(timeoutSeconds) || timeoutSeconds <= 0) {
    throw new TavilySearchError("INVALID_INPUT", "timeoutSeconds must be a positive number");
  }
  // Without a key the SDK silently switches to "keyless" mode, so fail here instead
  if (!client && !apiKey) {
    throw new TavilySearchError("MISSING_API_KEY", "TAVILY_API_KEY is not set");
  }

  const sdk = client ?? tavily({ apiKey, apiBaseURL });

  let response;
  try {
    response = await withDeadline(
      sdk.search(cleanQuery, {
        searchDepth: "basic", // 1 credit ("advanced" costs 2)
        maxResults,
        includeUsage: true,
        timeout: timeoutSeconds,
        ...(country && { country }),
      }),
      // Backstop in case the SDK's own timeout never fires
      timeoutSeconds + 1,
    );
  } catch (error) {
    throw toSearchError(error, apiKey);
  }

  if (!Array.isArray(response?.results)) {
    throw new TavilySearchError("BAD_RESPONSE", "Tavily returned no results list");
  }

  return {
    query: cleanQuery,
    // Search results are untrusted: keep only web links
    results: response.results
      .filter((result) => isWebUrl(result?.url))
      .map((result) => ({
        title: String(result.title ?? "").trim(),
        url: result.url,
        snippet: String(result.content ?? "").trim().slice(0, MAX_SNIPPET_LENGTH),
        score: Number.isFinite(result.score) ? result.score : 0,
      })),
    creditsUsed: response.usage?.credits ?? null,
  };
}

function isWebUrl(value) {
  if (typeof value !== "string" || !URL.canParse(value)) return false;
  return ["http:", "https:"].includes(new URL(value).protocol);
}

async function withDeadline(promise, seconds) {
  let timer;
  const deadline = new Promise((_resolve, reject) => {
    timer = setTimeout(
      () => reject(new TavilySearchError("TIMEOUT", "Tavily search timed out")),
      seconds * 1000,
    );
  });
  try {
    return await Promise.race([promise, deadline]);
  } finally {
    clearTimeout(timer);
  }
}

// Build a new error from the status and message only. The original error is
// deliberately not attached, so request details can never reach the logs.
function toSearchError(error, apiKey) {
  if (error instanceof TavilySearchError) return error;

  const status = error?.status;
  // Redact the whole message first: cutting first could leave part of a key
  let message = String(error?.message ?? "Unknown error");
  if (apiKey) message = message.replaceAll(apiKey, "[redacted]");
  message = message.slice(0, 300);

  let code = "NETWORK";
  if (status === 401 || status === 403) code = "INVALID_API_KEY";
  else if (status === 429) code = "RATE_LIMITED";
  else if (status === 432 || status === 433) code = "QUOTA_EXCEEDED";
  else if (status >= 500) code = "SERVER_ERROR";
  else if (status >= 400) code = "BAD_REQUEST";
  else if (/timed out/i.test(message)) code = "TIMEOUT";

  return new TavilySearchError(code, `Tavily search failed: ${message}`, status);
}
