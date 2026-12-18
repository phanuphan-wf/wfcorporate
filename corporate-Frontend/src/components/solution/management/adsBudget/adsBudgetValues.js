export const MAX_CENTS = 9999999999;
export const keyOf = value => String(value ?? "").trim().toLowerCase();

// Use integer satang to avoid rounding drift when summing campaign budgets.
export function toCents(value) {
  const str = String(value ?? "").trim();
  if (!/^\d+(\.\d{1,2})?$/.test(str)) return null;
  const [whole, fraction = ""] = str.split(".");
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(cents) && cents <= MAX_CENTS ? cents : null;
}
export const sumCampaigns = campaigns => campaigns.reduce((sum, item) => sum + (toCents(item.budget) ?? 0), 0);
export const formatCents = cents => (cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const inputValue = value => value == null ? "" : String(value);

export function makeRow(media, data) {
  const saved = data.budgets.find(b => keyOf(b.ads) === keyOf(media.id));
  const campaigns = media.online ? data.campaigns.filter(c => keyOf(c.source) === keyOf(media.id)).map(c => ({ ...c, budget: inputValue(c.budget) })) : [];
  return { ads: media.id, budget: inputValue(saved?.budget), saved: !!saved,
    online: media.online, campaigns, editing: !saved, deleted: false, changed: false };
}

export function loadRows(data) {
  return data.media.filter(m => data.budgets.some(b => keyOf(b.ads) === keyOf(m.id)) ||
    (m.online && data.campaigns.some(c => keyOf(c.source) === keyOf(m.id) && Number(c.budget) > 0)))
    .map(m => ({ ...makeRow(m, data), editing: false, existing: true }));
}

export function rowCents(row) {
  if (row.deleted) return 0;
  if (row.online && (row.changed || !row.saved)) return sumCampaigns(row.campaigns);
  return toCents(row.budget) ?? 0;
}

export function changesFor(rows) {
  const changes = [];
  for (const row of rows) {
    if (row.deleted) {
      changes.push({ ads: row.ads, delete: true });
      continue;
    }
    if (!row.changed && row.existing) continue;
    if (!row.ads) continue;
    if (row.online) {
      if (!row.campaigns.length) throw new Error(row.ads + ": No campaigns found. Add UTM codes first.");
      if (!row.campaigns.some(c => c.budget !== "")) throw new Error(row.ads + ": Enter a budget for at least one campaign.");
      if (row.campaigns.some(c => c.budget !== "" && toCents(c.budget) === null) || sumCampaigns(row.campaigns) > MAX_CENTS)
        throw new Error(row.ads + ": Invalid budget (maximum THB 99,999,999.99 and up to 2 decimal places).");
      changes.push({ ads: row.ads, campaigns: row.campaigns.map(c => ({ code: c.code, budget: c.budget === "" ? 0 : toCents(c.budget) / 100 })) });
    } else {
      const cents = toCents(row.budget);
      if (cents === null) throw new Error(row.ads + ": Enter a valid budget (maximum THB 99,999,999.99 and up to 2 decimal places).");
      changes.push({ ads: row.ads, budget: cents / 100 });
    }
  }
  return changes;
}

export function availableMedia(media, rows, current) {
  const used = new Set(rows.filter(r => r !== current).map(r => keyOf(r.ads)));
  return media.filter(m => !used.has(keyOf(m.id)));
}

// Exhibition dates are Thailand calendar dates, not UTC instants.
const calendarDate = value => typeof value === "string" ? value.slice(0, 10) : "";
export function defaultExhibitionId(exhibitions, now = new Date()) {
  const today = new Date(now.getTime() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const dated = exhibitions.filter(ex => calendarDate(ex.startDate));
  const byDate = (a, b) => calendarDate(a.startDate).localeCompare(calendarDate(b.startDate));
  const active = dated.filter(ex => calendarDate(ex.startDate) <= today &&
    (calendarDate(ex.endDate) || calendarDate(ex.startDate)) >= today).sort((a, b) => byDate(b, a));
  if (active.length) return active[0].id;
  const upcoming = dated.filter(ex => calendarDate(ex.startDate) > today).sort(byDate);
  if (upcoming.length) return upcoming[0].id;
  const past = dated.sort((a, b) => byDate(b, a));
  return past[0]?.id ?? "";
}
