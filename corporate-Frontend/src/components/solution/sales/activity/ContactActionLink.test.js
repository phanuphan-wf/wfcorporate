import { contactHref } from "./ContactActionLink";

test("phone links normalize formatting and keep extension", () => {
  expect(contactHref("phone", " 02-123-4567 ")).toBe("tel:021234567");
  expect(contactHref("phone", "+66 (81) 123 4567")).toBe("tel:+66811234567");
  expect(contactHref("phone", "02-123-4567 ต่อ 89")).toBe("tel:021234567;ext=89");
  expect(contactHref("phone", "ไม่มี")).toBeNull();
  expect(contactHref("phone", "0")).toBeNull();
});

test("LINE links handle personal, official and existing invite links", () => {
  expect(contactHref("line", "supa.line")).toBe("https://line.me/ti/p/~supa.line");
  expect(contactHref("line", "~supa.line")).toBe("https://line.me/ti/p/~supa.line");
  expect(contactHref("line", "@example")).toBe("https://line.me/R/ti/p/%40example");
  expect(contactHref("line", "https://lin.ee/example")).toBe("https://lin.ee/example");
  expect(contactHref("line", "https://example.com/line")).toBeNull();
  expect(contactHref("line", "javascript:alert(1)")).toBeNull();
});

test("mail links use a recipient only and reject unsafe or missing values", () => {
  expect(contactHref("email", "contact@example.invalid")).toBe("mailto:contact@example.invalid");
  expect(contactHref("email", "contact+new@example.invalid")).toBe("mailto:contact%2Bnew@example.invalid");
  expect(contactHref("email", "contact@example.invalid?bcc=other@example.invalid")).toBeNull();
  expect(contactHref("email", "")).toBeNull();
});

test("website links open http or https addresses and reject unsafe values", () => {
  expect(contactHref("web", "www.example.com")).toBe("https://www.example.com/");
  expect(contactHref("web", "http://example.com/contact")).toBe("http://example.com/contact");
  expect(contactHref("web", "javascript:alert(1)")).toBeNull();
  expect(contactHref("web", "https://user:pass@example.com")).toBeNull();
  expect(contactHref("web", "ไม่ระบุ")).toBeNull();
});
