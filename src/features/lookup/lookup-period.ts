export type LookupPeriod = 'day' | 'week' | 'month';

export const LOOKUP_PERIODS: Record<LookupPeriod, string> = {
  month: 'Theo tháng',
  week: 'Theo tuần',
  day: 'Theo ngày',
};

const iso = (date: Date) => date.toISOString().slice(0, 10);
const calendarDate = (date: string) => new Date(`${date}T00:00:00Z`);

export function todayAtCenter() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts();
  const fields = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${fields.year}-${fields.month}-${fields.day}`;
}

export function parseLookupDate(value: string | null) {
  if (!value || !/^(19|20|21)\d{2}-\d{2}-\d{2}$/.test(value)) return null;
  const parsed = calendarDate(value);
  return Number.isFinite(parsed.getTime()) && iso(parsed) === value ? value : null;
}

function addDays(value: string, days: number) {
  const date = calendarDate(value);
  date.setUTCDate(date.getUTCDate() + days);
  return iso(date);
}

export function lookupRange(date: string, period: LookupPeriod) {
  if (period === 'day') return { start: date, end: date };
  if (period === 'week') {
    const weekday = (calendarDate(date).getUTCDay() + 6) % 7;
    const start = addDays(date, -weekday);
    return { start, end: addDays(start, 6) };
  }
  const start = `${date.slice(0, 7)}-01`;
  const end = calendarDate(start);
  end.setUTCMonth(end.getUTCMonth() + 1, 0);
  return { start, end: iso(end) };
}

export function moveLookupDate(date: string, period: LookupPeriod, step: -1 | 1) {
  if (period === 'day') return addDays(date, step);
  if (period === 'week') return addDays(date, 7 * step);
  const target = calendarDate(`${date.slice(0, 7)}-01`);
  target.setUTCMonth(target.getUTCMonth() + step);
  return iso(target);
}

const shortDate = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'UTC',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

export const displayLookupDate = (date: string) => shortDate.format(calendarDate(date));
