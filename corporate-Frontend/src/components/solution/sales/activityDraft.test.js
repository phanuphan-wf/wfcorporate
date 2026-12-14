import { outcomes, requiresOutcomeNote, findCustomers, emptyEvent, validateActivity, createActivityRows, sameBoothCount, updateBoothCount, groupActivityRows } from "./activityDraft";
import { canAccessSalesActivity } from "./salesAccess";

function draft() {
  return {
    customer: findCustomers("Modern")[0].customer,
    contact: "demo-contact-1",
    channel: "เข้าพบ",
    contactedAt: "2026-12-12T10:00",
    outcome: "ลูกค้าสนใจ", note: "สอบถามพื้นที่", followUp: "", followNote: "",
    events: {
      first: { ...emptyEvent(), expected: "4", proposed: "3" },
      second: { ...emptyEvent(), expected: "0" },
    },
  };
}

test("search matches illustrative customer and empty query returns no results", () => {
  expect(findCustomers("Modern")).toHaveLength(1);
  expect(findCustomers("")).toHaveLength(0);
});

test("multi-exhibition records are separate and zero differs from unknown", () => {
  const input = draft();
  expect(validateActivity(input)).toBe("");
  const rows = createActivityRows(input, "group");
  expect(rows).toHaveLength(2);
  expect(rows[0]).toMatchObject({ exhibitionId: "first", expected: 4, proposed: 3 });
  expect(rows[1]).toMatchObject({ exhibitionId: "second", expected: 0, proposed: null });
});

test("reject missing outcome, negative or fractional booths and invalid appointment", () => {
  const input = draft();
  input.outcome = "";
  expect(validateActivity(input)).not.toBe("");
  input.outcome = "ลูกค้าสนใจ";
  input.events.first.expected = "-1";
  expect(validateActivity(input)).not.toBe("");
  input.events.first.expected = "1.5";
  expect(validateActivity(input)).not.toBe("");
  input.events.first.expected = "1";
  input.followUp = "2026-12-12T09:00";
  expect(validateActivity(input)).not.toBe("");
  input.followUp = "2026-12-13T09:00";
  expect(validateActivity(input)).toBe("");
  input.followUp = "";
  input.followNote = "โทรกลับ";
  expect(validateActivity(input)).not.toBe("");
});

test("only confirmed sales roles and admin can access preview", () => {
  expect(canAccessSalesActivity({ Dept: 1, ALevel: 1 })).toBe(true);
  expect(canAccessSalesActivity({ Dept: 2, ALevel: 1 })).toBe(true);
  expect(canAccessSalesActivity({ Dept: 2, ALevel: 2 })).toBe(true);
  expect(canAccessSalesActivity({ Dept: 2, ALevel: 3 })).toBe(false);
  expect(canAccessSalesActivity({ Dept: 6, ALevel: 1 })).toBe(false);
  expect(canAccessSalesActivity(null)).toBe(false);
});


test("company and person searches resolve the same company and person search preselects contact", () => {
  const company = findCustomers("Modern", "company")[0];
  const person = findCustomers("สมชาย", "person")[0];
  expect(person.customer.id).toBe(company.customer.id);
  expect(person.contact.id).toBe("demo-contact-1");
  expect(person.customer.address).toBeTruthy();
  expect(person.customer.phone).toBeTruthy();
  expect(person.customer.email).toBeTruthy();
  expect(company.contact).toBeNull();
  expect(company.customer.contacts).toHaveLength(2);
  expect(findCustomers("สมชาย", "company")).toHaveLength(0);
  expect(findCustomers("Modern", "person")).toHaveLength(0);
});

test("first contact defaults expected from last booked exhibition, not proposed", () => {
  const customer = findCustomers("Modern")[0].customer;
  expect(emptyEvent(customer, "first", [])).toMatchObject({ expected: "6", proposed: "", expectedSource: "lastShow" });
  const newCustomer = findCustomers("Home")[0].customer;
  expect(emptyEvent(newCustomer, "first", [])).toMatchObject({ expected: "", proposed: "" });
});

test("reopen the same company and exhibition carries last saved expected and proposed, including zero", () => {
  const first = draft();
  const savedRows = createActivityRows(first, "group");
  const company = findCustomers("สมชาย", "person")[0].customer;
  expect(emptyEvent(company, "first", savedRows)).toMatchObject({ expected: "4", proposed: "3", expectedSource: "saved", proposedSource: "saved" });
  expect(emptyEvent(company, "second", savedRows)).toMatchObject({ expected: "0", proposed: "" });
  expect(emptyEvent(company, "other", savedRows)).toMatchObject({ expected: "6", proposed: "" });
  const anotherCustomer = findCustomers("Living Design")[0].customer;
  expect(emptyEvent(anotherCustomer, "first", savedRows)).toMatchObject({ expected: "3", proposed: "" });
  const newer = { ...savedRows[0], expected: null, proposed: 0 };
  expect(emptyEvent(company, "first", [newer, ...savedRows])).toMatchObject({ expected: "4", proposed: "0" });
});

test("reject contact from another company", () => {
  const input = draft();
  input.contact = "demo-contact-3";
  expect(validateActivity(input)).not.toBe("");
});


test("one shared outcome, note and follow-up are saved on every exhibition row and displayed as one activity", () => {
  const input = draft();
  input.followUp = "2026-12-13T09:00";
  input.followNote = "โทรกลับ";
  const rows = createActivityRows(input, "group");
  rows.forEach(r => expect(r).toMatchObject({ groupId: "group", outcome: "ลูกค้าสนใจ", note: "สอบถามพื้นที่", followUp: input.followUp, followNote: input.followNote }));
  const grouped = groupActivityRows(rows);
  expect(grouped).toHaveLength(1);
  expect(grouped[0].exhibitions).toHaveLength(2);
  expect(groupActivityRows(rows, "second")[0].exhibitions).toHaveLength(1);
});

test("counts can be applied to all selected exhibitions or independently, without overwriting another field", () => {
  let events = draft().events;
  expect(sameBoothCount(events, "expected")).toBe(false);
  events = updateBoothCount(events, "expected", "6");
  expect(sameBoothCount(events, "expected")).toBe(true);
  expect(events.first.expected).toBe("6");
  expect(events.second.expected).toBe("6");
  expect(events.first.proposed).toBe("3");
  events = updateBoothCount(events, "expected", "8", "second");
  expect(events.first.expected).toBe("6");
  expect(events.second.expected).toBe("8");
  expect(sameBoothCount(events, "expected")).toBe(false);
  events = updateBoothCount(events, "proposed", "0", "second");
  expect(events.second.proposed).toBe("0");
  expect(events.first.proposed).toBe("3");
});

test("all nine quick log outcomes have explicit and consistent note requirements", () => {
  expect(outcomes).toHaveLength(9);
  const required = ["เจรจาต่อรอง", "ปฏิเสธเข้าร่วมงาน", "อื่น ๆ"];
  for (const outcome of outcomes) {
    const input = { ...draft(), outcome, note: "" };
    expect(requiresOutcomeNote(outcome)).toBe(required.includes(outcome));
    if (required.includes(outcome)) {
      expect(validateActivity(input)).toContain("กรุณาระบุรายละเอียดเพิ่มเติม");
      expect(validateActivity({ ...input, note: "   " })).not.toBe("");
      expect(validateActivity({ ...input, note: "รายละเอียด" })).toBe("");
    } else {
      expect(validateActivity(input)).toBe("");
      expect(createActivityRows(input, "group").every(row => row.note === null)).toBe(true);
    }
  }
  expect(validateActivity({ ...draft(), outcome: "unknown" })).not.toBe("");
});
