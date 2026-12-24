// Marketing-specific page access. Other departments retain their existing rules.
export const MARKETING_DEPARTMENT_ID = 14;
export const marketingLeadAccess = { dept: MARKETING_DEPARTMENT_ID, acc: 1 };

const reportPaths = new Set([
  "/solution/management/adsbudget",
  "/solution/inside/report/buyerreport",
  "/solution/frontdesk/visitordata",
]);
const webPaths = new Set([
  "/solution/datawarehouse/herobanner",
  "/solution/datawarehouse/highlightex",
  "/solution/datawarehouse/calenderexpo",
  "/solution/datawarehouse/news",
  "/solution/datawarehouse/joinus",
]);

const normalize = path => ("/" + String(path || "").replace(/^\/+/, ""))
  .replace(/\/+$/, "").toLowerCase();
export const isMarketing = user => String(user?.Dept) === String(MARKETING_DEPARTMENT_ID);
export const isMarketingLead = user => isMarketing(user) && String(user?.ALevel) === "1";
export const canManageMarketingWeb = user => isMarketing(user) && ["1", "2"].includes(String(user?.ALevel));

export function canViewMarketingItem(user, item, parent = null) {
  if (!isMarketing(user)) return false;
  // Keep the old ALL baseline, including the parent group's permission. Visitor
  // Data and Collection History are not unrestricted when their parent is restricted.
  if (item.show === "all" && (!parent || parent.show === "all") && item.url) return true;
  const path = normalize(item.url);
  return (isMarketingLead(user) && reportPaths.has(path)) ||
    (canManageMarketingWeb(user) && webPaths.has(path));
}

export function canViewMarketingRoute(user, pathname, navItems) {
  if (!isMarketing(user)) return true;
  const path = normalize(pathname);
  if (path === "/solution") return true;
  // Job List has a separate detail/edit route without its own menu item.
  if (canManageMarketingWeb(user) && /^\/solution\/datawarehouse\/joinus\/[^/]+$/.test(path)) return true;
  return navItems.some(parent => parent.sub
    ? parent.sub.some(item => normalize(item.url) === path && canViewMarketingItem(user, item, parent))
    : normalize(parent.url) === path && canViewMarketingItem(user, parent));
}
