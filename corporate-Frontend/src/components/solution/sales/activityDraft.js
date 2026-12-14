// UI-only preview: no API calls or persistent storage.
export const channels = ["โทรศัพท์", "LINE", "Email", "เข้าพบ", "อื่น ๆ"];
export const outcomes = [
  "ติดต่อไม่ได้", "ให้ข้อมูลแล้ว", "ลูกค้าสนใจ", "ขอใบเสนอราคา", "รอพิจารณา",
  "เจรจาต่อรอง", "ยืนยันเข้าร่วมงาน", "ปฏิเสธเข้าร่วมงาน", "อื่น ๆ",
];

export function requiresOutcomeNote(outcome) {
  return ["เจรจาต่อรอง", "ปฏิเสธเข้าร่วมงาน", "อื่น ๆ"].includes(outcome);
}
export const demoCustomers = [
  {
    id: "demo-1", name: "Modern Living (ตัวอย่าง)", brand: "Modern Living",
    address: "99/1 ถนนตัวอย่าง เขตบางนา กรุงเทพฯ 10260", phone: "000-000-0001", email: "modern@example.invalid",
    contacts: [
      { id: "demo-contact-1", name: "คุณสมชาย", position: "เจ้าของกิจการ", phone: "000-000-0011" },
      { id: "demo-contact-2", name: "คุณสุภา", position: "ฝ่ายการตลาด", phone: "000-000-0012" },
    ],
    lastBooked: { exhibitionName: "Home Mega Show 2026 (ตัวอย่าง)", booths: 6 },
  },
  {
    id: "demo-2", name: "Living Design (ตัวอย่าง)", brand: "Living Design",
    address: "99/2 ถนนตัวอย่าง เขตลาดกระบัง กรุงเทพฯ 10520", phone: "000-000-0002", email: "living@example.invalid",
    contacts: [{ id: "demo-contact-3", name: "คุณนิด", position: "ฝ่ายขาย", phone: "000-000-0013" }],
    lastBooked: { exhibitionName: "Furniture Grand Sale 2026 (ตัวอย่าง)", booths: 3 },
  },
  {
    id: "demo-3", name: "Home Studio (ตัวอย่าง)", brand: "Home Studio",
    address: "99/3 ถนนตัวอย่าง เขตสวนหลวง กรุงเทพฯ 10250", phone: "000-000-0003", email: "home@example.invalid",
    contacts: [{ id: "demo-contact-4", name: "คุณมิ้น", position: "ผู้จัดการ", phone: "000-000-0014" }],
    lastBooked: null,
  },
];
export const demoExhibitions = [
  { id: "demo-ex-1", name: "Home Mega Show 2027 (ตัวอย่าง)" },
  { id: "demo-ex-2", name: "Furniture Grand Sale 2027 (ตัวอย่าง)" },
  { id: "demo-ex-3", name: "Furniture Fair 2027 (ตัวอย่าง)" },
];

// Records are in most-recently-saved order. Never carry a proposal across exhibitions.
export function emptyEvent(customer = null, exhibitionId = "", records = []) {
  const relevant = records.filter(r => r.customer.id === customer?.id && r.exhibitionId === exhibitionId);
  const priorExpected = relevant.find(r => r.expected != null)?.expected;
  const priorProposed = relevant.find(r => r.proposed != null)?.proposed;
  const expected = priorExpected ?? customer?.lastBooked?.booths;
  return {
    expected: expected == null ? "" : String(expected),
    proposed: priorProposed == null ? "" : String(priorProposed),
    expectedSource: priorExpected != null ? "saved" : expected != null ? "lastShow" : "none",
    proposedSource: priorProposed != null ? "saved" : "none",
  };
}

export function findCustomers(query, mode = "company") {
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

// Shared edit applies to all currently selected exhibitions; per-exhibition edit
// changes only the selected row. A blank value is distinct from zero.
export function sameBoothCount(events, field) {
  return new Set(Object.values(events).map(event => event[field])).size <= 1;
}

export function updateBoothCount(events, field, value, exhibitionId = null) {
  return Object.fromEntries(Object.entries(events).map(([id, event]) => [
    id, exhibitionId === null || id === exhibitionId
      ? { ...event, [field]: value, [field + "Source"]: "edited" }
      : event,
  ]));
}

export function validateActivity(draft) {
  if (!draft.customer || !draft.contactedAt || !draft.channel) return "กรุณาเลือกลูกค้า วันเวลา และช่องทางติดต่อ";
  if (draft.contact && !draft.customer.contacts.some(c => c.id === draft.contact)) return "ผู้ติดต่อไม่อยู่ในบริษัทที่เลือก";
  if (!Object.keys(draft.events).length) return "กรุณาเลือกอย่างน้อย 1 Exhibition";
  if (!outcomes.includes(draft.outcome)) return "กรุณาระบุผลการติดต่อ";
  if (requiresOutcomeNote(draft.outcome) && !draft.note.trim()) return "กรุณาระบุรายละเอียดเพิ่มเติมสำหรับผลการติดต่อ: " + draft.outcome;
  if (draft.note.length > 2000 || draft.followNote.length > 500) return "รายละเอียดการติดต่อหรือสิ่งที่ต้องทำยาวเกินกำหนด";
  if (draft.followUp && draft.followUp <= draft.contactedAt) return "วันนัดติดตามต้องอยู่หลังวันเวลาที่ติดต่อ";
  if (draft.followNote.trim() && !draft.followUp) return "กรุณาระบุวันเวลานัดติดตาม";
  for (const event of Object.values(draft.events)) {
    for (const count of [event.expected, event.proposed]) {
      if (count !== "" && (!Number.isInteger(Number(count)) || Number(count) < 0 || Number(count) > 2147483647)) {
        return "จำนวนบูธต้องเป็นจำนวนเต็มไม่ติดลบ";
      }
    }
  }
  return "";
}

export function createActivityRows(draft, groupId) {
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

// One visible history item per contact even though storage rows are per exhibition.
export function groupActivityRows(rows, filter = "") {
  const groups = new Map();
  for (const row of rows) {
    const key = row.groupId;
    if (filter && row.exhibitionId !== filter) continue;
    if (!groups.has(key)) groups.set(key, { ...row, exhibitions: [] });
    groups.get(key).exhibitions.push(row);
  }
  return [...groups.values()];
}
