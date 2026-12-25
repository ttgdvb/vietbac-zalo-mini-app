import type { LookupLesson } from './lookup.api';
import { displayLookupDate, lookupRange, todayAtCenter } from './lookup-period';

const weekdays = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const labels = {
  present: 'Có mặt',
  excused: 'Vắng có phép',
  cancelled: 'Đã hủy',
  unmarked: 'Chưa điểm danh',
  scheduled: 'Có lịch',
  other: 'Đã điểm danh',
};
const colors = {
  present: 'bg-green-600 text-white',
  excused: 'bg-amber-500 text-primary',
  cancelled: 'bg-slate-200 text-slate-600 line-through',
  scheduled: 'bg-blue-100 text-blue-900',
  unmarked: 'bg-orange-100 text-orange-900',
  other: 'bg-purple-100 text-purple-900',
};

interface Props {
  date: string;
  lessons: LookupLesson[];
  selectedDay: string | null;
  onSelect: (day: string | null) => void;
}

export function MonthCalendar({ date, lessons, selectedDay, onSelect }: Props) {
  const { start, end } = lookupRange(date, 'month');
  const offset = (new Date(start).getUTCDay() + 6) % 7;
  const today = todayAtCenter();
  const byDate = new Map<string, LookupLesson[]>();
  const counts = new Map<string, number>();
  for (const lesson of lessons) {
    const entries = byDate.get(lesson.date) ?? [];
    entries.push(lesson);
    byDate.set(lesson.date, entries);
    const label = lesson.statusLabel || labels[lesson.status];
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  return (
    <div>
      <p
        id="lookup-summary"
        className="mb-1 text-center text-body-md font-medium"
        aria-live="polite"
      >
        {Array.from(counts, ([label, count]) => `${count} ${label.toLowerCase()}`).join(' · ') ||
          'Chưa có buổi học'}
      </p>
      <div className="grid grid-cols-7 text-center text-body-md">
        {weekdays.map((day) => (
          <span key={day} className="py-1 text-body-sm text-meta">
            {day}
          </span>
        ))}
        {Array.from({ length: Number(end.slice(-2)) }, (_, i) => {
          const day = start.slice(0, 8) + String(i + 1).padStart(2, '0');
          const entries = byDate.get(day) ?? [];
          const status =
            entries.find((item) => item.status === 'present')?.status ?? entries[0]?.status;
          const isToday = today === day;
          const selected = selectedDay === day;
          const color = status
            ? colors[status]
            : isToday
              ? 'bg-brand text-white'
              : 'text-secondary';
          return (
            <button
              type="button"
              key={day}
              style={i === 0 ? { gridColumnStart: offset + 1 } : undefined}
              className="relative flex min-h-11 items-center justify-center border-t border-divider sm:min-h-16"
              aria-label={[
                displayLookupDate(day),
                ...entries.map((l) => l.statusLabel || labels[l.status]),
              ].join(', ')}
              aria-current={isToday ? 'date' : undefined}
              aria-pressed={selected}
              onClick={() => onSelect(selected ? null : day)}
            >
              <span
                className={`flex size-8 items-center justify-center rounded-full ${color} ${selected || (isToday && status) ? 'ring-2 ring-brand ring-offset-1' : ''}`}
              >
                {i + 1}
              </span>
              {entries.length > 1 && (
                <span className="absolute right-0 top-0 text-caption font-bold text-brand">
                  {entries.length}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {selectedDay && (
        <button
          type="button"
          className="mt-2 w-full py-2 text-body-md text-brand"
          onClick={() => onSelect(null)}
        >
          Xem lại cả tháng
        </button>
      )}
    </div>
  );
}
