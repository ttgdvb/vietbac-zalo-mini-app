import type { LookupClass } from './lookup.api';
import { displayLookupDate, todayAtCenter } from './lookup-period';

const weekdays = ['', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'];
const topics = { ALGEBRA: 'Đại số', GEOMETRY: 'Hình học' };
const time = (value: string) => value.slice(0, 5);

export function Timetable({ classes }: { classes: LookupClass[] }) {
  const today = todayAtCenter();
  if (!classes.length) return <p className="text-body-md text-meta">Chưa có lớp được xếp lịch.</p>;
  return (
    <div className="divide-y divide-divider">
      {classes.map((item) => (
        <article key={item.enrollmentId} className="py-3 last:pb-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold text-body-lg text-primary">{item.className}</h3>
            {item.type === 'MAIN' ? (
              <span className="rounded-md bg-blue-50 px-2 py-1 text-body-sm text-blue-800">
                Lớp chính
              </span>
            ) : (
              <span className="rounded-md bg-purple-50 px-2 py-1 text-body-sm text-purple-800">
                Lớp học đuổi · Lịch riêng
              </span>
            )}
          </div>
          <p className="mt-1 text-body-sm text-meta">
            {[
              item.subjectName,
              item.branchName,
              item.startsOn > today && 'Từ ' + displayLookupDate(item.startsOn),
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
          {!item.schedule.length && <p className="mt-2 text-body-md">Chưa xếp ca học.</p>}
          {item.schedule.map((slot) => (
            <div
              key={[slot.weekday, slot.startTime, slot.mathTopic, slot.startsOn].join('-')}
              className="mt-2 rounded-lg bg-surface px-3 py-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-1 text-body-md">
                <span>
                  {weekdays[slot.weekday]}
                  {slot.mathTopic && ' · ' + topics[slot.mathTopic]}
                </span>
                <span className="font-medium tabular-nums text-primary">
                  {slot.startTime && slot.endTime
                    ? time(slot.startTime) + ' – ' + time(slot.endTime)
                    : slot.shiftName}
                </span>
              </div>
              {(slot.startsOn > today || slot.endedOn) && (
                <p className="mt-1 text-body-sm text-meta">
                  Từ {displayLookupDate(slot.startsOn)}
                  {slot.endedOn && ' đến ' + displayLookupDate(slot.endedOn)}
                </p>
              )}
            </div>
          ))}
          {item.moves.map((move) => (
            <p
              key={move.fromDate + move.fromStartTime}
              className="mt-2 rounded-lg bg-amber-50 p-2 text-body-sm text-amber-900"
            >
              Buổi {time(move.fromStartTime)} ngày {displayLookupDate(move.fromDate)} chuyển sang{' '}
              {time(move.toStartTime)} – {time(move.toEndTime)} ngày{' '}
              {displayLookupDate(move.toDate)}.
            </p>
          ))}
        </article>
      ))}
    </div>
  );
}
