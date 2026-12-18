import {
  initialQuotation,
  quotationTotals,
  validateQuotation,
  lineAmount,
} from "./quotationValues";
import { canAccessQuotation } from "./quotationAccess";
import { quotationMarkup } from "./QuotationPrint";

const ready = () => ({
  ...initialQuotation(
    { name: "Sales", surname: "Demo" },
    {
      activityId: "activity-1",
      customerId: 123,
      customerName: "Example Customer",
      customerAddress: "Test Address",
      contactId: 9,
      contactName: "Example Contact",
      exhibitionId: "I001",
      exhibitionName: "Furniture Fair",
      proposedBooths: 2,
    },
    "2026-12-14",
  ),
  exhibition: {
    id: "I001",
    name: "Furniture Fair",
    venue: "IMPACT",
    startDate: "2027-01-09",
    endDate: "2027-01-17",
  },
  items: [
    {
      description: "พื้นที่",
      quantity: "2",
      unit: "บูธ",
      unitPrice: "64200",
      discount: "0",
    },
  ],
});

test("handoff preserves activity and customer identity, proposed quantity and document dates", () => {
  const doc = ready();
  expect(doc.activityId).toBe("activity-1");
  expect(doc.customer.id).toBe(123);
  expect(doc.contactId).toBe(9);
  expect(doc.preparedBy).toBe("Sales Demo");
  expect(doc.validUntil).toBe("2026-12-28");
  expect(doc.items[0].quantity).toBe("2");
  expect(validateQuotation(doc)).toBe("");
});

test("matches the approved inclusive VAT example and rounds after line discounts", () => {
  const doc = ready();
  expect(quotationTotals(doc)).toEqual({
    beforeDiscount: 128400,
    discount: 0,
    lineTotal: 128400,
    subtotal: 120000,
    vat: 8400,
    total: 128400,
  });
  doc.items[0].discount = "1070";
  expect(quotationTotals(doc)).toMatchObject({
    subtotal: 119000,
    vat: 8330,
    total: 127330,
  });
  doc.priceIncludesVat = false;
  expect(quotationTotals(doc)).toMatchObject({
    subtotal: 127330,
    vat: 8913.1,
    total: 136243.1,
  });
  expect(
    lineAmount({ quantity: "1.25", unitPrice: "1.02", discount: "0" }),
  ).toBe(1.28);
});

test("validates dates, customer contact membership, discount and decimal bounds", () => {
  expect(validateQuotation({ ...ready(), validUntil: "2026-12-13" })).not.toBe(
    "",
  );
  expect(validateQuotation({ ...ready(), contactId: 88 })).not.toBe("");
  for (const patch of [
    { quantity: "0" },
    { quantity: "1.001" },
    { discount: "-1" },
    { discount: "999999" },
    { unitPrice: "" },
  ]) {
    const doc = ready();
    doc.items[0] = { ...doc.items[0], ...patch };
    expect(validateQuotation(doc)).not.toBe("");
  }
  expect(validateQuotation({ ...ready(), items: [] })).not.toBe("");
  expect(validateQuotation({ ...ready(), customer: null })).not.toBe("");
});

test("print is sample-only, single document; organizer has no signature border", () => {
  const doc = ready();
  doc.items[0].discount = "1070";
  const html = quotationMarkup(doc);
  const page = new DOMParser().parseFromString(html, "text/html");
  expect(page.querySelectorAll("section")).toHaveLength(1);
  expect(page.querySelector(".sign .organizer").textContent).toContain(
    "ผู้จัดงาน",
  );
  expect(page.querySelector("style").textContent).toContain(
    ".sign .organizer{border-top:0}",
  );
  expect(page.querySelector("style").textContent).toContain(
    "url('/fonts/Sarabun-Regular.ttf')",
  );
  expect(page.querySelector(".quotation-watermark")).not.toBeNull();
  expect(page.querySelector(".total").textContent).toContain("127,330.00");
  expect(page.querySelector("tbody").textContent).toContain("1,070.00");
  expect(page.body.textContent).not.toContain("ยอดชำระสุทธิ");
});

test("preview menu permissions mirror Sales and Pre Exhibition", () => {
  expect(canAccessQuotation({ Dept: 2, ALevel: 2 })).toBe(true);
  expect(canAccessQuotation({ Dept: 2, ALevel: 3 })).toBe(false);
  expect(canAccessQuotation({ Dept: 3, ALevel: 2 }, true)).toBe(true);
  expect(canAccessQuotation({ Dept: 3, ALevel: 2 })).toBe(false);
  expect(canAccessQuotation({ Dept: 2, ALevel: 2 }, true)).toBe(false);
  expect(canAccessQuotation({ Dept: 6, ALevel: 1 }, true)).toBe(false);
});
