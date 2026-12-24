// Pure function tests: no network and no API keys. All companies are made up.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { extractBusinessInfo } from "../src/utils/extract.js";

const extract = (text, title = "", url = "https://www.sharmacargo.in/") =>
  extractBusinessInfo({ url, title, text });
const phonesIn = (text) => extract(text).phones;
const addressIn = (text) => extract(text).address;
const nameFrom = (title, url, text = "") => extract(text, title, url).companyName;

describe("extractBusinessInfo", () => {
  it("reads a realistic company page", () => {
    const text = `Skip to Main Content

- Home
- About
- Contact

+919812345670

service@sharmacargo.in service@sharmacargo.in

# SHARMA CARGO PVT LTD

Moving goods since 1998. ISO 9001:2015 certified, with 250000 sq ft of space.

## Contact

Plot 12, MIDC Circle, Opp. City Service Station, Bhosari, Maharashtra 411026, India

Sales@SharmaCargo.in

020 1234 5678 / 98123 45670`;

    assert.deepEqual(extract(text, "Sharma Cargo | Logistic Services | Pune"), {
      website: "https://www.sharmacargo.in/",
      companyName: "Sharma Cargo",
      emails: ["service@sharmacargo.in", "sales@sharmacargo.in"],
      phones: ["+919812345670", "+912012345678"],
      address: "Plot 12, MIDC Circle, Opp. City Service Station, Bhosari, Maharashtra 411026, India",
    });
  });

  it("leaves missing information empty", () => {
    assert.deepEqual(extract("We deliver on time, every time.", "Best Logistics Company in Pune"), {
      website: "https://www.sharmacargo.in/",
      companyName: null,
      emails: [],
      phones: [],
      address: null,
    });
  });
});

describe("emails", () => {
  it("keeps different emails once each and skips image names", () => {
    const text = "Info@a-one.co.in, info@a-one.co.in. sales.pune@a-one.co.in logo@2x.png @a-one";
    assert.deepEqual(extract(text).emails, ["info@a-one.co.in", "sales.pune@a-one.co.in"]);
  });

  it("drops a label that is stuck to an email (real CargoLink example)", () => {
    const text =
      "- info@cargolink.in\n\nCustomer Support Executiveinfo@cargolink.in · +91 91300 69693";
    assert.deepEqual(extract(text).emails, ["info@cargolink.in"]);
  });

  it("keeps real emails that end like another email", () => {
    for (const text of [
      "service@a.in puneservice@a.in",
      "info@a.in sales-info@a.in",
      "info@a.in Sales.info@a.in",
      "INFO@A.IN SALESINFO@A.IN",
      "info@a.in Salesinfo@b.in",
    ]) {
      assert.deepEqual(extract(text).emails, text.toLowerCase().split(" "), text);
    }
  });

  it("reads an email next to a label or punctuation", () => {
    for (const text of [
      "Email: info@a.in", "Email:info@a.in", "E-mail - info@a.in.", "(info@a.in)", "<info@a.in>",
      "[info@a.in]", "mailto:info@a.in?subject=Hi", "Sales/info@a.in, call us", "-info@a.in",
      "...info@a.in", "_info@a.in_", "Info@a.in",
    ]) {
      assert.deepEqual(extract(text).emails, ["info@a.in"], text);
    }
  });
});

describe("phones", () => {
  it("reads the usual Indian styles", () => {
    for (const [text, expected] of [
      ["Call 9812345670", "+919812345670"],
      ["Ph.98123 45670", "+919812345670"],
      ["981 234 5670", "+919812345670"],
      ["+91-9812345670", "+919812345670"],
      ["+91 98 12 34 56 70", "+919812345670"],
      ["919812345670", "+919812345670"],
      ["09812345670", "+919812345670"],
      ["(020) 1234 5678", "+912012345678"],
      ["+91-020-12345678", "+912012345678"],
      ["0253-2345678", "+912532345678"],
      ["Toll free 1800 123 4567", "18001234567"],
    ]) {
      assert.deepEqual(phonesIn(text), [expected], text);
    }
  });

  it("keeps several numbers in order", () => {
    assert.deepEqual(phonesIn("9812345670/020-12345678, +91 9812345671"), [
      "+919812345670", "+912012345678", "+919812345671",
    ]);
  });

  it("ignores numbers that are not phone numbers", () => {
    for (const text of [
      "Holiday on 15-08-2020", "01-01-2020 to 31-12-2021", "2019-2020 2021-2022",
      "GST No. 27AAKCP0322P1Z5", "GSTIN: 9812345670", "CIN U63000PN2018PTC178332",
      "Pune 411026", "Pune 411 026, Mumbai 400 001",
      "Account No: 9812345670", "Order ID 9812345670",
      "Aadhaar 9812 3456 7012", "ID 1355849293221377", "981234567012345",
      "70000-80000 sq ft", "8,000+ trips and 1,200+ clients", "ISO 9001 2015 14001",
      "+1 981 234 5670", "+44 7911 123456",
    ]) {
      assert.deepEqual(phonesIn(text), [], text);
    }
  });
});

describe("address", () => {
  it("joins the lines of one address", () => {
    assert.equal(
      addressIn("* Office No. 4, 2nd Floor,  \n   City Plaza, Above Bank,  \n   Baner, Pune 411 045"),
      "Office No. 4, 2nd Floor, City Plaza, Above Bank, Baner, Pune 411 045",
    );
    assert.equal(addressIn("Plot 5, MIDC Road\nBhosari, Pune-411026"), "Plot 5, MIDC Road, Bhosari, Pune-411026");
  });

  it("does not join lines that are not part of the address", () => {
    const address = "Plot 5, MIDC Road, Pune 411026";
    for (const text of [
      `Fast and safe delivery\n${address}`, // ordinary sentence
      `## Our offices,\n${address}`, // heading
      `Fast and safe,\n\n${address}`, // blank line in between
      `- Free pickup,\n- ${address}`, // another bullet point
      `Andheri, Mumbai 400053,\n${address}`, // a different address
    ]) {
      assert.equal(addressIn(text), address, text);
    }
  });

  it("removes labels, phones and emails around the address", () => {
    assert.equal(
      addressIn("Registered Address: Plot 5, MIDC Road, Pune 411026 Phone 9812345670 a@b.in"),
      "Plot 5, MIDC Road, Pune 411026",
    );
  });

  it("returns the first of several addresses", () => {
    assert.equal(
      addressIn("Plot 5, MIDC Road, Pune 411026\nShop No 2, Link Road, Mumbai 400053"),
      "Plot 5, MIDC Road, Pune 411026",
    );
  });

  it("is null when there is no clear address", () => {
    for (const text of [
      "Pune, Maharashtra", "Plot 5, MIDC Road, Pune", "Warehouse near Pune, 250000 sq ft",
      "We delivered 150000, on time", "Office 5, Main Road, +971 501 234 567",
    ]) {
      assert.equal(addressIn(text), null, text);
    }
  });
});

describe("company name", () => {
  it("prefers a legal name in the title", () => {
    assert.equal(nameFrom("Contact – Verma Movers Pvt Ltd", "https://vmpl.in/"), "Verma Movers Pvt Ltd");
    assert.equal(nameFrom("Home - Verma Pvt. Ltd., Pune", "https://vmpl.in/"), "Verma Pvt. Ltd.");
    assert.equal(nameFrom("Verma Foods LLP | Snacks", "https://vmpl.in/"), "Verma Foods LLP");
  });

  it("uses the part of the title that matches the website", () => {
    assert.equal(nameFrom("Transport Services | Verma Movers", "https://www.verma-movers.com/"), "Verma Movers");
  });

  it("does not trust common words shared with the website", () => {
    for (const [title, url] of [
      ["Logistics Company | Pune", "https://logisticscompany.in/"],
      ["Pune Logistics Services", "https://punelogistics.com/"],
      ["Best Verma Movers in Pune", "https://vermamovers.com/"],
    ]) {
      assert.equal(nameFrom(title, url), null, title);
    }
  });

  it("uses a legal name in the text only if it matches the website", () => {
    const text = "Our clients: Patel Steel Pvt Ltd\nVerma Movers Private Limited is based in Pune.";
    assert.equal(nameFrom("Home", "https://vermamovers.com/", text), "Verma Movers Private Limited");
    assert.equal(nameFrom("Home", "https://example.com/", text), null);
  });
});
