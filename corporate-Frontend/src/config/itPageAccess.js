// IT Level 1 may open every internal page. This is not a grant of business
// transaction permissions; those are checked separately by the backend.
export const IT_DEPARTMENT_ID = 13;

export function isItLead(user) {
  return String(user?.Dept) === String(IT_DEPARTMENT_ID) &&
    String(user?.ALevel) === "1";
}

export function canViewMenuItem(user, show) {
  return isItLead(user) || show === "all" ||
    (Array.isArray(show) && show.some(s => s.dept == user?.Dept && s.acc == user?.ALevel));
}
