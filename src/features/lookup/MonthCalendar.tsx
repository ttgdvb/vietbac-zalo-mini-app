import type { LookupLesson } from './lookup.api';
import {
  countByStatus,
  dayStatuses,
  lessonLabel,
  splitDay,
  STATUS_LABELS,
  STATUS_SOLID,
} from './lesson-status';
import { displayLookupDate, lookupRange, todayAtCenter } from './lookup-period';

const weekdays = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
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
  for (const lesson of lessons) {
    const entries = byDate.get(lesson.date) ?? [];
    entries.push(lesson);
    byDate.set(lesson.date, entries);
  }
  const counts = countByStatus(lessons);
  return (
    <div>
      {counts.length ? (
        <dl
          aria-live="polite"
          aria-label="Tổng hợp tháng"
          className="mb-3 flex flex-wrap gap-x-2 gap-y-2 text-title-sm"
        >
          {counts.map(([status, count]) => (
            // Two per row; a name too long for half the row takes the whole row instead of wrapping.
            <div
              key={status}
              className="flex min-w-max grow basis-[calc(50%-0.25rem)] items-center gap-1 whitespace-nowrap"
            >
              <span
                aria-hidden="true"
                className={`size-3 shrink-0 rounded-full ${STATUS_SOLID[status]}`}
              />
              <dt className="text-secondary">{STATUS_LABELS[status]}:</dt>
              <dd className="font-semibold text-primary">{count} buổi</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p aria-live="polite" className="mb-1 text-center text-body-md font-medium">
          Chưa có buổi học
        </p>
      )}
      <div className="grid grid-cols-7 text-center text-body-md">
        {weekdays.map((day) => (
          <span key={day} className="py-1 text-body-sm text-meta">
            {day}
          </span>
        ))}
        {Array.from({ length: Number(end.slice(-2)) }, (_, i) => {
          const day = start.slice(0, 8) + String(i + 1).padStart(2, '0');
          const entries = byDate.get(day) ?? [];
          const statuses = dayStatuses(entries);
          const split = statuses.length > 1 ? splitDay(statuses) : null;
          const isToday = today === day;
          const selected = selectedDay === day;
          const color = split
            ? split.className
            : statuses.length
              ? STATUS_SOLID[statuses[0]]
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
                ...entries.map((l) => [lessonLabel(l), l.note].filter(Boolean).join(' ')),
              ].join(', ')}
              aria-current={isToday ? 'date' : undefined}
              aria-pressed={selected}
              onClick={() => onSelect(selected ? null : day)}
            >
              <span
                className={`flex size-8 items-center justify-center rounded-full ${color} ${selected || (isToday && statuses.length) ? 'ring-2 ring-brand ring-offset-1' : ''}`}
                style={split ? { background: split.background } : undefined}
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
