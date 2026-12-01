import { realDate } from "../bootcamp-cms/form.js";

const ZONE = "Asia/Jakarta";
const DAY = 86_400_000;
const SHIFT = 7 * 3_600_000;
const annual = /^\d{2}-\d{2}$/;

export const wibDay = (date) => new Date(+date + SHIFT).toISOString().slice(0, 10);
export const dateLabel = (date, options = { day: "numeric", month: "short" }) =>
  date.toLocaleDateString("id-ID", { ...options, timeZone: ZONE });

export function validWindow({ open, close }) {
  if (annual.test(open) && annual.test(close)) return realDate(`2000-${open}`) && realDate(`2000-${close}`);
  return realDate(open) && realDate(close) && close >= open;
}

function period(window, year) {
  const repeat = annual.test(window.open);
  const openDate = repeat ? `${year}-${window.open}` : window.open;
  const closeDate = repeat ? `${year + Number(window.close < window.open)}-${window.close}` : window.close;
  if (!realDate(openDate) || !realDate(closeDate)) return null;
  const open = new Date(`${openDate}T00:00:00+07:00`);
  const close = new Date(+new Date(`${closeDate}T00:00:00+07:00`) + DAY - 1);
  return { ...window, open, close, openDate, closeDate };
}

function periods(windows, years) {
  return windows.filter(validWindow).flatMap((window) => (annual.test(window.open) ? years : [0]).map((year) => period(window, year)).filter(Boolean));
}

export function nextWindow(item, now) {
  if (!now || !item.windows.length) return null;
  const year = Number(wibDay(now).slice(0, 4));
  const current = periods(item.windows, Array.from({ length: 7 }, (_, index) => year - 1 + index)).filter((window) => window.close >= now);
  const active = current.filter((window) => window.open <= now).sort((a, b) => a.close - b.close)[0];
  const upcoming = active ?? current.sort((a, b) => a.open - b.open)[0];
  if (!upcoming) return null;
  return { ...upcoming, state: active ? "buka" : "segera", days: Math.ceil(((active ? active.close : upcoming.open) - now) / DAY) };
}

export function registrationOpen(item, now, window) {
  const { availability, mode, href, form } = item.registration;
  if (item.hidden || (mode === "form" ? !form?.sections.length : !href)) return false;
  return availability === "manual" || (availability === "scheduled" && (window === undefined ? nextWindow(item, now) : window)?.state === "buka");
}

export function yearWindows(item, now) {
  const year = Number(wibDay(now).slice(0, 4));
  const start = `${year}-01-01`;
  const end = `${year}-12-31`;
  const position = (value, inclusive = false) => {
    const [y, m, d] = value.split("-").map(Number);
    return m - 1 + (d - Number(!inclusive)) / new Date(Date.UTC(y, m, 0)).getUTCDate();
  };
  return periods(item.windows, [year - 1, year]).filter((window) => window.closeDate >= start && window.openDate <= end).map((window) => ({
    ...window,
    from: window.openDate < start ? 0 : position(window.openDate),
    to: window.closeDate > end ? 12 : position(window.closeDate, true),
    active: window.open <= now && now <= window.close,
  }));
}
