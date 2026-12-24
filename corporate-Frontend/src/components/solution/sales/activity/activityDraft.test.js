import { outcomes, requiresOutcomeNote, emptyEvent, validateActivity, sameBoothCount, updateBoothCount, groupActivityRows, activityPayload, createActivityId } from "./activityDraft";
import { canAccessSalesActivity } from "./salesAccess";

const demoCustomers = [
  {
    id: "demo-1", name: "Modern Living (ตัวอย่าง)", brand: "Modern Living",
    address: "99/1 ถนนตัวอย่าง เขตบางนา กรุงเทพฯ 10260", phone: "000-000-0001", email: "modern@example.invalid",
    contacts: [
      { id: "demo-contact-1", name: "คุณสมชาย", position: "เจ้าของกิจการ", phone: "000-000-0011" },
      { id: "demo-contact-2", name: "คุณสุภา", position: "ฝ่ายการตลาด", phone: "000-000-0012" },
    ],
    lastBooked: { exhibitionId: "demo-past-ex-1", exhibitionName: "Home Mega Show 2026 (ตัวอย่าง)", booths: 6 },
  },
  {
    id: "demo-2", name: "Living Design (ตัวอย่าง)", brand: "Living Design",
    address: "99/2 ถนนตัวอย่าง เขตลาดกระบัง กรุงเทพฯ 10520", phone: "000-000-0002", email: "living@example.invalid",
    contacts: [{ id: "demo-contact-3", name: "คุณนิด", position: "ฝ่ายขาย", phone: "000-000-0013" }],
    lastBooked: { exhibitionId: "demo-past-ex-2", exhibitionName: "Furniture Grand Sale 2026 (ตัวอย่าง)", booths: 3 },
  },
  {
    id: "demo-3", name: "Home Studio (ตัวอย่าง)", brand: "Home Studio",
    address: "99/3 ถนนตัวอย่าง เขตสวนหลวง กรุงเทพฯ 10250", phone: "000-000-0003", email: "home@example.invalid",
    contacts: [{ id: "demo-contact-4", name: "คุณมิ้น", position: "ผู้จัดการ", phone: "000-000-0014" }],
    lastBooked: null,
  },
];
function findCustomers(query, mode = "company") {
  const value = query.trim().toLowerCase();
  if (!value) return [];
  const matches = fields => fields.some(s => s?.toLowerCase().includes(value));
  if (mode === "person") {
    return demoCustomers.flatMap(customer => customer.contacts
      .filter(contact => matches([contact.name, contact.phone]))
      .map(contact => ({ customer, contact })));
  }
  return demoCustomers.filter(c => matches([c.name, c.brand, c.phone]))
    .map(customer => ({ customer, contact: null }));
}

function createActivityRows(draft, groupId) {
  return Object.entries(draft.events).map(([exhibitionId, event]) => ({
    id: groupId + "-" + exhibitionId,
    groupId,
    customer: draft.customer,
    contact: draft.contact,
    channel: draft.channel,
    contactedAt: draft.contactedAt,
    exhibitionId,
    outcome: draft.outcome,
    note: draft.note.trim() || null,
    followUp: draft.followUp,
    followNote: draft.followNote,
    expected: event.expected === "" ? null : Number(event.expected),
    proposed: event.proposed === "" ? null : Number(event.proposed),
  }));
}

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

test("reject missing outcome, negative or over-precision booths and invalid appointment", () => {
  const input = draft();
  input.outcome = "";
  expect(validateActivity(input)).not.toBe("");
  input.outcome = "ลูกค้าสนใจ";
  input.events.first.expected = "-1";
  expect(validateActivity(input)).not.toBe("");
  input.events.first.expected = "1.555";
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

test("only confirmed sales roles and admin can access Sales Activity", () => {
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

test("real save sends IDs, one outcome, and distinct booth counts including zero and null", () => {
  const input = draft();
  input.customer = { ...input.customer, id: "123" };
  input.contact = "9";
  const payload = activityPayload(input);
  expect(payload).toMatchObject({ customerId: 123, contactId: 9, outcome: input.outcome,
    exhibitions: [
      { exhibitionId: "first", expectedBooths: 4, proposedBooths: 3 },
      { exhibitionId: "second", expectedBooths: 0, proposedBooths: null }
    ]
  });
  expect(payload).not.toHaveProperty("customer");
  expect(payload).not.toHaveProperty("saleId");
});

test("activity ID uses browser UUID or secure fallback for older mobile browsers", () => {
  const native = { randomUUID: jest.fn(() => "12345678-1234-4234-8234-123456789012") };
  expect(createActivityId(native)).toBe("12345678-1234-4234-8234-123456789012");
  expect(native.randomUUID).toHaveBeenCalledTimes(1);
  const legacy = { getRandomValues: jest.fn(bytes => bytes.fill(255)) };
  expect(createActivityId(legacy)).toBe("ffffffff-ffff-4fff-bfff-ffffffffffff");
  expect(legacy.getRandomValues).toHaveBeenCalledTimes(1);
  expect(() => createActivityId({})).toThrow("Web Crypto unavailable");
});


test("decimal booths are accepted and sent without truncation, while invalid precision is rejected", () => {
  const input = draft();
  input.events.first.expected = "1.25";
  input.events.first.proposed = "0.5";
  expect(validateActivity(input)).toBe("");
  expect(activityPayload(input).exhibitions[0]).toMatchObject({ expectedBooths: 1.25, proposedBooths: 0.5 });
  input.events.first.expected = "9999999999.99";
  expect(validateActivity(input)).toBe("");
  input.events.first.expected = "10000000000";
  expect(validateActivity(input)).not.toBe("");
  input.events.first.expected = "0.001";
  expect(validateActivity(input)).not.toBe("");
  input.events.first.expected = "0";
  input.events.first.proposed = "";
  expect(validateActivity(input)).toBe("");
  expect(activityPayload(input).exhibitions[0]).toMatchObject({ expectedBooths: 0, proposedBooths: null });
});

test("last show quantity defaults to two decimals; saved decimals and numeric equality are preserved", () => {
  const customer = { ...draft().customer, lastBooked: { booths: 3.333333 } };
  expect(emptyEvent(customer, "first", []).expected).toBe("3.33");
  const rows = [{ customer, exhibitionId: "first", expected: 2.5, proposed: 1.25 }];
  expect(emptyEvent(customer, "first", rows)).toMatchObject({ expected: "2.5", proposed: "1.25" });
  expect(sameBoothCount({ a: { expected: "1.50" }, b: { expected: "1.5" } }, "expected")).toBe(true);
});
