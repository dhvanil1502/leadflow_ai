// Pure function tests: no network and no API keys.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { classifyPage } from "../src/utils/classify.js";

describe("classifyPage", () => {
  it("labels all ten results of our real Pune search as lists", () => {
    for (const [url, title] of [
      ["https://housing.com/news/logistics-companies-pune", "Top logistics companies in Pune"],
      ["https://punelist.com/2021/09/logistics-companies-in-pune.html", "List of Top Logistics Companies in Pune - Punelist"],
      ["https://builtinpune.in/articles/logistics-companies-in-pune", "21 Logistics Companies in Pune to Know | Built In Pune"],
      ["https://askdaman.com/logistics-companies-in-pune", "Top 10 Best Logistics Companies In Pune | 2025"],
      ["https://navata.com/cms/logistics-companies-in-pune", "Best 10 Logistics Companies In Pune - Navata"],
      ["https://www.aajenterprises.com/logistics-companies-in-pune", "Top 10 Best Logistics Companies in Pune"],
      ["https://fulfillment.shiprocket.in/blog/logistics-companies-in-pune", "Top 10 Logistics Companies in Pune (Updated - 2025) - Shiprocket Fulfillment"],
      ["https://cargolinked.com/directory/city/pune", "Freight Forwarders & Logistics Companies in Pune, India | CargoLinked"],
      ["https://www.goodfirms.co/supply-chain-logistics-companies/pune", "Best Logistics Companies in Pune - 2026 Reviews | Goodfirms"],
      ["https://impact-logistics.in/best-logistics-companies-in-pune.php", "Best Logistics Companies in pune"],
    ]) {
      assert.equal(classifyPage(url, title), "list", url);
    }
  });

  it("labels company pages as websites", () => {
    for (const [url, title] of [
      ["https://www.example.co.in/", "Example Logistics Pvt. Ltd."],
      ["https://example.in/contact-us", "Contact Us | Example Transport"],
      ["https://example.com/", "Best Logistics Company in Pune | Example"],
      ["https://example.com/", "Valve Manufacturers in Pune | Example Valves"],
      ["https://example.com/", undefined],
    ]) {
      assert.equal(classifyPage(url, title), "website", title);
    }
  });

  it("recognises known sites and their subdomains", () => {
    assert.equal(classifyPage("https://in.linkedin.com/company/example", "Example"), "social");
    assert.equal(classifyPage("https://www.justdial.com/Pune/Logistics", "Logistics"), "list");
    assert.equal(classifyPage("https://en.wikipedia.org/wiki/Pune", "Pune"), "ignore");
  });

  it("recognises the directories found in our own searches", () => {
    for (const url of [
      "https://www.bizgrowthup.com/listings/example-pune",
      "https://directory.udyojak.org/business/example",
      "https://nagdevistreet.com/company/example",
      "https://org.nears.me/example",
      "https://www.ibphub.com/companydesc/pune/example/1",
    ]) {
      assert.equal(classifyPage(url, "Example Logistics Pvt. Ltd."), "list", url);
    }
  });

  it("is not fooled by similar names", () => {
    assert.equal(classifyPage("https://fedex.com/", "FedEx"), "website"); // ends in "x.com"
    assert.equal(classifyPage("https://example.com/newsletter", "Example"), "website");
  });

  it("ignores documents and unsafe URLs", () => {
    assert.equal(classifyPage("https://example.com/brochure.PDF", "Example"), "ignore");
    assert.equal(classifyPage("http://localhost/admin", "Example"), "ignore");
    assert.equal(classifyPage("not a url", "Example"), "ignore");
  });
});
