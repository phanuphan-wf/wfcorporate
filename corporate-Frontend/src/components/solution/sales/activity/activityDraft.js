// Sales activity form validation and payload helpers.
export const channels = ["โทรศัพท์", "LINE", "Email", "เข้าพบ", "อื่น ๆ"];
export const outcomes = [
  "ติดต่อไม่ได้", "ให้ข้อมูลแล้ว", "ลูกค้าสนใจ", "ขอใบเสนอราคา", "รอพิจารณา",
  "เจรจาต่อรอง", "ยืนยันเข้าร่วมงาน", "ปฏิเสธเข้าร่วมงาน", "อื่น ๆ",
];

export function requiresOutcomeNote(outcome) {
  return ["เจรจาต่อรอง", "ปฏิเสธเข้าร่วมงาน", "อื่น ๆ"].includes(outcome);
}
// Display labels only; keep the underlying exhibition ID unchanged.
export function exhibitionLabel(exhibition) {
  if (!exhibition) return "";
  const { id, name } = exhibition;
  return name && id != null && id !== "" ? name + " (" + id + ")" : name || String(id ?? "");
}

// Last booked quantities may be computed from area and contain more than two decimals.
export function formatBoothCount(count) {
  if (count == null || count === "") return "";
  const number = Number(count);
  return Number.isFinite(number) ? String(Number(number.toFixed(2))) : "";
}

// Records are in most-recently-saved order. Never carry a proposal across exhibitions.
export function emptyEvent(customer = null, exhibitionId = "", records = []) {
  const relevant = records.filter(r => r.customer.id === customer?.id && r.exhibitionId === exhibitionId);
  const priorExpected = relevant.find(r => r.expected != null)?.expected;
  const priorProposed = relevant.find(r => r.proposed != null)?.proposed;
  const expected = priorExpected ?? customer?.lastBooked?.booths;
  return {
    expected: formatBoothCount(expected),
    proposed: formatBoothCount(priorProposed),
    expectedSource: priorExpected != null ? "saved" : expected != null ? "lastShow" : "none",
    proposedSource: priorProposed != null ? "saved" : "none",
  };
}

// Shared edit applies to all currently selected exhibitions; per-exhibition edit
// changes only the selected row. A blank value is distinct from zero.
export function sameBoothCount(events, field) {
  return new Set(Object.values(events).map(event => event[field] === "" ? "" : Number(event[field]))).size <= 1;
}

export function updateBoothCount(events, field, value, exhibitionId = null) {
  return Object.fromEntries(Object.entries(events).map(([id, event]) => [
    id, exhibitionId === null || id === exhibitionId
      ? { ...event, [field]: value, [field + "Source"]: "edited" }
      : event,
  ]));
}

export function validateActivity(draft) {
  if (!draft.customer || !draft.contactedAt || !channels.includes(draft.channel)) return "กรุณาเลือกลูกค้า วันเวลา และช่องทางติดต่อ";
  if (draft.contact && !draft.customer.contacts.some(c => c.id === draft.contact)) return "ผู้ติดต่อไม่อยู่ในบริษัทที่เลือก";
  if (!Object.keys(draft.events).length) return "กรุณาเลือกอย่างน้อย 1 Exhibition";
  if (!outcomes.includes(draft.outcome)) return "กรุณาระบุผลการติดต่อ";
  if (requiresOutcomeNote(draft.outcome) && !draft.note.trim()) return "กรุณาระบุรายละเอียดเพิ่มเติมสำหรับผลการติดต่อ: " + draft.outcome;
  if (draft.note.length > 2000 || draft.followNote.length > 500) return "รายละเอียดการติดต่อหรือสิ่งที่ต้องทำยาวเกินกำหนด";
  if (draft.followUp && draft.followUp <= draft.contactedAt) return "วันนัดติดตามต้องอยู่หลังวันเวลาที่ติดต่อ";
  if (draft.followNote.trim() && !draft.followUp) return "กรุณาระบุวันเวลานัดติดตาม";
  for (const event of Object.values(draft.events)) {
    for (const count of [event.expected, event.proposed]) {
      if (count !== "" && (!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(String(count)) || Number(count) > 9999999999.99)) {
        return "จำนวนบูธต้องไม่ติดลบ และมีทศนิยมไม่เกิน 2 ตำแหน่ง (ไม่เกิน 9,999,999,999.99)";
      }
    }
  }
  return "";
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

// Send only master IDs, shared contact information, and counts for each exhibition.
export function activityPayload(draft) {
  return {
    customerId: Number(draft.customer.id),
    contactId: draft.contact ? Number(draft.contact) : null,
    contactedAt: draft.contactedAt,
    channel: draft.channel,
    outcome: draft.outcome,
    note: draft.note.trim(),
    followUpAt: draft.followUp || null,
    followUpNote: draft.followNote.trim(),
    exhibitions: Object.entries(draft.events).map(([exhibitionId, event]) => ({
      exhibitionId,
      expectedBooths: event.expected === "" ? null : Number(event.expected),
      proposedBooths: event.proposed === "" ? null : Number(event.proposed),
    })),
  };
}


// Use browser Web Crypto; support browsers without randomUUID without weakening randomness.
export function createActivityId(crypto = window.crypto) {
  if (typeof crypto?.randomUUID === "function") return crypto.randomUUID();
  if (typeof crypto?.getRandomValues !== "function") {
    throw new Error("Web Crypto unavailable");
  }
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16),
    hex.slice(16, 20), hex.slice(20)].join("-");
}
