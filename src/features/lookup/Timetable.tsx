import type { LookupClass } from './lookup.api';
import { displayLookupDate, todayAtCenter } from './lookup-period';

const weekdays = ['', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const topics = { ALGEBRA: 'Đại số', GEOMETRY: 'Hình học' };
const time = (value: string) => value.slice(0, 5);

/** One accent per class, in turn: the left edge of its card and its class chip. */
const accents = [
  { edge: 'border-l-blue-500', chip: 'bg-blue-50 text-blue-800' },
  { edge: 'border-l-emerald-500', chip: 'bg-emerald-50 text-emerald-800' },
  { edge: 'border-l-purple-500', chip: 'bg-purple-50 text-purple-800' },
  { edge: 'border-l-amber-500', chip: 'bg-amber-50 text-amber-900' },
  { edge: 'border-l-rose-500', chip: 'bg-rose-50 text-rose-800' },
];

/** "CS Hùng Sơn" from the branch name of the center's system, unless it already says so. */
export const branchTitle = (name: string) => (/^(cơ sở|cs)\b/i.test(name) ? name : 'CS ' + name);

/**
 * The branch named in the timetable title: the student's own, else the one all classes share.
 * A class at another branch still shows its branch on its card.
 */
export function timetableBranch(studentBranch: string | null, classes: LookupClass[]) {
  if (studentBranch) return studentBranch;
  const branches = new Set(classes.map((item) => item.branchName));
  return branches.size === 1 ? [...branches][0] : null;
}

/** "3 môn · 7 buổi/tuần": the subjects and the weekly lessons of all classes. */
export function timetableStats(classes: LookupClass[]) {
  const subjects = new Set(classes.map((item) => item.subjectName || item.className));
  const lessons = classes.reduce((sum, item) => sum + item.schedule.length, 0);
  return `${subjects.size} môn · ${lessons} buổi/tuần`;
}

export function Timetable({
  classes,
  branchName,
}: {
  classes: LookupClass[];
  /** The branch already named in the title. */
  branchName: string | null;
}) {
  const today = todayAtCenter();
  if (!classes.length)
    return <p className="mt-3 text-body-md text-meta">Chưa có lớp được xếp lịch.</p>;
  return (
    <div className="mt-3 space-y-3">
      {classes.map((item, index) => {
        const accent = accents[index % accents.length];
        const typeLabel = item.typeLabel || (item.type === 'MAIN' ? 'Lớp chính' : 'Lớp học đuổi');
        const subtitle = [
          item.branchName !== branchName && item.branchName,
          item.startsOn > today && 'Từ ' + displayLookupDate(item.startsOn),
        ]
          .filter(Boolean)
          .join(' · ');
        const slots = [...item.schedule].sort(
          (a, b) => a.weekday - b.weekday || a.startTime.localeCompare(b.startTime)
        );
        return (
          <article
            key={item.enrollmentId}
            className={`rounded-xl border border-l-4 border-divider bg-white p-3 ${accent.edge}`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-body-lg font-semibold text-primary">
                  {item.subjectName || item.className}
                </h3>
                {subtitle && <p className="mt-0.5 text-body-sm text-meta">{subtitle}</p>}
              </div>
              <span className={`shrink-0 rounded-md px-2 py-1 text-body-sm ${accent.chip}`}>
                {item.subjectName ? `${item.className} · ${typeLabel}` : typeLabel}
              </span>
            </div>
            {slots.length ? (
              <ul className="mt-2 flex flex-wrap gap-2" aria-label="Lịch học trong tuần">
                {slots.map((slot) => (
                  <li
                    key={[slot.weekday, slot.startTime, slot.mathTopic, slot.startsOn].join('-')}
                    className="rounded-md border border-divider px-2 py-1 text-body-sm tabular-nums text-primary"
                  >
                    {weekdays[slot.weekday]}:{' '}
                    {slot.startTime ? time(slot.startTime) : slot.shiftName}
                    {slot.mathTopic && ' · ' + topics[slot.mathTopic]}
                    {(slot.startsOn > today || slot.endedOn) && (
                      <span className="text-meta">
                        {' '}
                        (từ {displayLookupDate(slot.startsOn)}
                        {slot.endedOn && ' đến ' + displayLookupDate(slot.endedOn)})
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-body-md">Chưa xếp ca học.</p>
            )}
            {item.moves.map((move) => (
              <p
                key={move.fromDate + move.fromStartTime}
                className="mt-2 rounded-lg bg-amber-50 p-2 text-body-sm text-amber-900"
              >
                Buổi {time(move.fromStartTime)} ngày {displayLookupDate(move.fromDate)} chuyển sang{' '}
                {time(move.toStartTime)} ngày {displayLookupDate(move.toDate)}.
              </p>
            ))}
          </article>
        );
      })}
    </div>
  );
}
