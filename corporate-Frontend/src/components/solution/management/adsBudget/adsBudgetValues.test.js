import { availableMedia, changesFor, defaultExhibitionId, loadRows, makeRow, rowCents, sumCampaigns, toCents } from "./adsBudgetValues";
import { canManageAdsBudget } from "./adsBudgetAccess";

const media = [{ id: "facebook", online: true }, { id: "tv", online: false }, { id: "google", online: true }];
const data = { media, budgets: [{ ads: "facebook", budget: 1234.56 }, { ads: "tv", budget: 200 }],
  campaigns: [{ code: "a", source: "Facebook", campaign: "A", adstype: "video", budget: 0 },
    { code: "b", source: "facebook", campaign: "A", adstype: "image", budget: 0 },
    { code: "c", source: "google", campaign: "B", budget: 0 }] };

test("existing budget stays unchanged until actual campaign edit", () => {
  const rows = loadRows(data);
  expect(rows.map(r => r.ads)).toEqual(["facebook", "tv"]);
  expect(rowCents(rows[0])).toBe(123456);
  expect(changesFor(rows)).toEqual([]);
  expect(changesFor([{ ...rows[0], editing: true }, { ...rows[1], changed: true, budget: "300" }]))
    .toEqual([{ ads: "tv", budget: 300 }]);
});

test("selected media disappears from other dropdowns", () => {
  const rows = loadRows(data);
  expect(availableMedia(media, rows).map(m => m.id)).toEqual(["google"]);
  expect(availableMedia(media, rows, rows[0]).map(m => m.id)).toEqual(["facebook", "google"]);
});

test("online campaign budgets sum exactly and are submitted by code", () => {
  const row = loadRows(data)[0];
  const edited = { ...row, changed: true, campaigns: [{ ...row.campaigns[0], budget: "0.10" }, { ...row.campaigns[1], budget: "0.20" }] };
  expect(rowCents(edited)).toBe(30);
  expect(sumCampaigns(edited.campaigns)).toBe(30);
  expect(changesFor([edited])).toEqual([{ ads: "facebook", campaigns: [{ code: "a", budget: 0.1 }, { code: "b", budget: 0.2 }] }]);
});

test("deletion is staged and no other media changes", () => {
  const rows = loadRows(data);
  expect(changesFor([{ ...rows[0], deleted: true }, rows[1]])).toEqual([{ ads: "facebook", delete: true }]);
  expect(rowCents({ ...rows[0], deleted: true })).toBe(0);
});

test("existing campaign budget without a summary appears but is not overwritten by another save", () => {
  const rows = loadRows({ ...data, campaigns: data.campaigns.map(c => c.code === "c" ? { ...c, budget: 50 } : c) });
  expect(rows.map(r => r.ads)).toContain("google");
  expect(rowCents(rows[2])).toBe(5000);
  expect(changesFor(rows)).toEqual([]);
});

test("reject invalid amounts and campaign sum overflow", () => {
  ["", "-1", "1.001", "1e4", "100000000", "abc"].forEach(value => expect(toCents(value)).toBeNull());
  expect(toCents("99999999.99")).toBe(9999999999);
  const row = loadRows(data)[0];
  expect(() => changesFor([{ ...row, changed: true, campaigns: row.campaigns.map(c => ({ ...c, budget: "60000000" })) }])).toThrow();
  expect(() => changesFor([{ ...makeRow(media[2], { ...data, campaigns: [] }), changed: true }])).toThrow();
});

test("blank add row is ignored; explicit zero is valid", () => {
  expect(changesFor([{ ads: "", campaigns: [] }, { ...makeRow(media[1], { ...data, budgets: [] }), budget: "0" }])).toEqual([{ ads: "tv", budget: 0 }]);
});

test("permissions restrict management to Dept 1 Access 1 or 2", () => {
  expect(canManageAdsBudget({ Dept: 1, ALevel: 1 })).toBe(true);
  expect(canManageAdsBudget({ Dept: "1", ALevel: "2" })).toBe(true);
  expect(canManageAdsBudget({ Dept: 1, ALevel: 3 })).toBe(false);
  expect(canManageAdsBudget({ Dept: 2, ALevel: 1 })).toBe(false);
  expect(canManageAdsBudget(null)).toBe(false);
});

const ex = (id, startDate, endDate = startDate) => ({ id, startDate, endDate });
const now = new Date("2026-12-18T06:00:00Z");

test("default prioritizes an ongoing exhibition with the latest start date", () => {
  const shows = [
    ex("future", "2027-01-10", "2027-01-20"),
    ex("older-active", "2026-12-15", "2026-12-19"),
    ex("active", "2026-12-18T00:00:00", "2026-12-18T00:00:00"),
    ex("past", "2026-12-01", "2026-12-15"),
  ];
  expect(defaultExhibitionId(shows, now)).toBe("active");
});

test("default chooses nearest future exhibition when none is ongoing", () => {
  const shows = [ex("later", "2027-02-01"), ex("past", "2026-12-17"), ex("next", "2027-01-03")];
  expect(defaultExhibitionId(shows, now)).toBe("next");
});

test("default falls back to latest past exhibition or no selection", () => {
  expect(defaultExhibitionId([ex("older", "2026-11-30"), ex("undated", null), ex("recent", "2026-12-01")], now)).toBe("recent");
  expect(defaultExhibitionId([], now)).toBe("");
});

test("default uses Thailand date and includes an exhibition's final day", () => {
  const shows = [ex("next", "2026-12-19"), ex("active", "2026-12-17", "2026-12-18")];
  expect(defaultExhibitionId(shows, new Date("2026-12-17T18:00:00Z"))).toBe("active");
  expect(defaultExhibitionId(shows, new Date("2026-12-18T17:00:00Z"))).toBe("next");
});
