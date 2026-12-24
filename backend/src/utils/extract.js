// Finds business details in the text of a company web page.
// It only copies what is written on the page. If something is missing or
// unclear, the result is null or an empty list: we never guess.

// ── Patterns ───────────────────────────────────

// An email starts with a letter or digit, so "-info@a.in" gives "info@a.in"
const EMAIL = /[a-z0-9][a-z0-9._%+-]{0,63}@[a-z0-9.-]+\.[a-z]{2,}/gi;
const IMAGE_FILE = /\.(png|jpe?g|gif|svg|webp)$/i; // "logo@2x.png" is not an email

// The three ways Indian phone numbers are written
const WITH_CODE = /(?:\+91[ -]{0,3}0?|0)[1-9]\d(?:[ -]{0,3}\d){8}/; // +91 ... or 020 ...
const MOBILE = /(?:91[ -]?)?(?:[6-9]\d{9}|[6-9]\d{4}[ -]\d{5}|[6-9]\d{2}[ -]\d{3}[ -]\d{4})/;
const TOLL_FREE = /18[06]0(?:[ -]?\d){6,7}/;
// Any of the three, but not in the middle of a longer number, a code such as a
// GST number, or a foreign number such as +1 ...
const PHONE = new RegExp(
  `(?<![\\w=]|\\d[-.]|\\+\\d{0,3}[ -]{0,3})(?:${WITH_CODE.source}|${MOBILE.source}|${TOLL_FREE.source})(?!\\w)`,
  "g",
);
// Words just before a number that show it is not a phone number
const OTHER_NUMBER = /\b(account|a\/c|invoice|order|registration|licen[cs]e|gst\w*|cin|iec)\b[^\d\n]*$/i;

// Six digits such as 411026 or 411 026, but not "250000 sq ft"
const PIN_CODE = /(?<!\d|\d[ -])[1-9]\d{2} ?\d{3}(?![ -]?\d| ?(?:sq|kg|ton|\+))/i;
const ADDRESS_WORD =
  /\b(road|rd|street|lane|marg|highway|nagar|colony|chowk|floor|plot|building|block|sector|phase|midc|gat|survey|opp|near|office no|shop no)\b/i;
const MAX_ADDRESS_LENGTH = 200; // longer than this is a paragraph, not an address

const LEGAL_NAME = /^.*?\b(?:(?:pvt|private)[ .]*(?:ltd|limited)\b\.?|llp\b)/i;
// Advertising such as "Best Logistics Company in Pune" is not a name
const ADVERT_WORD = /\b(in|is|for|best|top)\b/i;
// Words that many companies share, so they do not identify any one of them
const COMMON_WORDS = new Set([
  "home", "contact", "about", "the", "company", "services", "service", "solutions", "group",
  "logistics", "logistic", "transport", "transportation", "cargo", "freight", "courier", "express",
  "packers", "movers", "warehouse", "warehousing", "supply", "software", "digital", "web",
  "construction", "industrial", "global", "national", "india", "indian", "pune", "mumbai", "delhi",
  "bangalore", "bengaluru", "hyderabad", "chennai", "kolkata", "ahmedabad",
]);

// ── Main function ──────────────────────────────

/**
 * @param {{ url: string, title: string, text: string }} page  from scrapeWebsite()
 * @returns {{ website: string, companyName: string|null, emails: string[],
 *             phones: string[], address: string|null }}
 */
export function extractBusinessInfo({ url, title, text }) {
  const cleanText = text
    .replace(/\u00a0/g, " ") // a special space that web pages often use
    .replace(/\u200b|\*\*|\\(?=_)/g, ""); // invisible characters and Markdown marks

  return {
    website: url,
    companyName: findCompanyName(title, cleanText, new URL(url).hostname),
    emails: findEmails(cleanText),
    phones: findPhones(cleanText),
    address: findAddress(cleanText),
  };
}

// ── Emails and phones ──────────────────────────

function findEmails(text) {
  const found = text.match(EMAIL) ?? [];
  const emails = found
    .filter((email) => !IMAGE_FILE.test(email) && !hasLabelStuckToIt(email, found))
    .map((email) => email.toLowerCase());
  return [...new Set(emails)]; // a Set keeps each value once
}

// Pages sometimes lose a space: "Support Executiveinfo@a.in". We only call it a
// mistake if "info@a.in" is also on the page and the extra part is written like
// a label ("Executive"). So "puneservice@a.in" is kept next to "service@a.in".
function hasLabelStuckToIt(email, allEmails) {
  return allEmails.some((other) => {
    const extraPart = email.slice(0, -other.length);
    return email.toLowerCase().endsWith(other.toLowerCase()) && /^[A-Z][a-z]+$/.test(extraPart);
  });
}

function findPhones(text) {
  const plain = text.replace(/[()]/g, " "); // (020) 3200 3900
  const phones = new Set();

  for (const match of plain.matchAll(PHONE)) {
    const textBefore = plain.slice(Math.max(0, match.index - 30), match.index);
    const digits = match[0].replace(/\D/g, "");
    const isRange = /^\d\d000\d\d000$/.test(digits); // "80000-90000 sq ft"
    if (OTHER_NUMBER.test(textBefore) || isRange) continue;

    // One style for every number, so the same number is not listed twice
    const isTollFree = /^18[06]0/.test(digits);
    phones.add(isTollFree ? digits : `+91${digits.slice(-10)}`);
  }
  return [...phones];
}

// ── Address ────────────────────────────────────

// Look for a line with a PIN code, then add the lines above that belong to it
function findAddress(text) {
  const lines = text
    .split("\n")
    .map((line) => line.replace(EMAIL, "").replace(PHONE, "").trim());

  for (let i = 0; i < lines.length; i += 1) {
    const pin = lines[i].match(PIN_CODE);
    if (!pin) continue;

    // Stop at the PIN code, keeping "India" if it comes next
    const end = pin.index + pin[0].length;
    const country = lines[i].slice(end).match(/^[ ,.-]*India\b/i)?.[0] ?? "";
    let address = lines[i].slice(0, end) + country;

    let start = i;
    while (start > 0 && !isNewItem(lines[start]) && continuesBelow(lines[start - 1])) {
      start -= 1;
      address = `${lines[start].replace(/,$/, "")}, ${address}`;
    }

    address = address
      .replace(/^.*\b(address|office)\s*:\s*/i, "") // "Corporate office: ..."
      .replace(/^[^\p{L}\p{N}]+/u, "") // bullets and icons
      .replace(/\s+/g, " ");
    if (address.includes(",") && ADDRESS_WORD.test(address) && address.length <= MAX_ADDRESS_LENGTH) {
      return address;
    }
  }
  return null;
}

// Headings and bullet points start something new
function isNewItem(line) {
  return /^(#|[-*•] )/.test(line);
}

// A line is part of the address below it if it ends with a comma, or is itself
// written like an address ("Plot 5, MIDC Road"). A line with its own PIN code is
// a different address.
function continuesBelow(line) {
  if (line === "" || line.startsWith("#") || PIN_CODE.test(line)) return false;
  return line.endsWith(",") || (ADDRESS_WORD.test(line) && line.includes(",") && line.length <= 80);
}

// ── Company name ───────────────────────────────

function findCompanyName(title, text, hostname) {
  const titleParts = splitIntoParts(title);

  // 1. A legal name in the title: "Contact - Dev Logistics Pvt Ltd"
  const legalName = titleParts.map(getLegalName).find(Boolean);
  if (legalName) return legalName;

  // 2. A part of the title that matches the website address
  const matchingPart = titleParts.find((part) => isNameLike(part) && matchesWebsite(part, hostname));
  if (matchingPart) return matchingPart;

  // 3. A legal name in the text, only if it matches the website address.
  //    Without that check we could return the name of a client.
  const namesInText = text.split("\n").flatMap(splitIntoParts).map(getLegalName);
  return namesInText.find((name) => name && matchesWebsite(name, hostname)) ?? null;
}

// "Eben Logistics | Logistic Services | Pune" has three parts
function splitIntoParts(line) {
  return line
    .split(/[|–—:•]| - /)
    .map((part) => part.replace(/^[^\p{L}\p{N}]+/u, "").replace(/^welcome to /i, "").trim())
    .filter(Boolean);
}

function getLegalName(part) {
  const name = part.match(LEGAL_NAME)?.[0];
  return name && isNameLike(name) ? name : null;
}

function isNameLike(part) {
  return part.length <= 60 && !ADVERT_WORD.test(part);
}

// Does the website address start with the first word of the name?
// "Eben Logistics" matches ebenlogistic.com. Common words never count, so
// "Logistics Company" does not match logisticshub.com.
function matchesWebsite(name, hostname) {
  const firstWord = name.toLowerCase().match(/^[a-z0-9]+/)?.[0] ?? "";
  if (firstWord.length < 3 || COMMON_WORDS.has(firstWord)) return false;
  return hostname.split(".").some((part) => part.startsWith(firstWord));
}
