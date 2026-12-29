import type { LookupLesson } from './lookup.api';

export type LessonStatus = LookupLesson['status'];

/** Order of the month legend and of the summaries, so each status keeps its place. */
const STATUS_ORDER: LessonStatus[] = [
  'present',
  'makeup',
  'supplementary',
  'excused',
  'unreachable',
  'other',
  'unmarked',
  'scheduled',
  'cancelled',
];

export const STATUS_LABELS: Record<LessonStatus, string> = {
  present: 'Học chính',
  makeup: 'Học bù',
  supplementary: 'Tăng cường',
  excused: 'Vắng phép',
  unreachable: 'Không liên hệ được',
  other: 'Đã điểm danh',
  unmarked: 'Chưa điểm danh',
  scheduled: 'Sắp học',
  cancelled: 'Đã hủy',
};

/** Solid colors: days of the month calendar and the dots of its legend. */
export const STATUS_SOLID: Record<LessonStatus, string> = {
  present: 'bg-green-600 text-white',
  makeup: 'bg-violet-600 text-white',
  supplementary: 'bg-cyan-700 text-white',
  excused: 'bg-amber-500 text-primary',
  unreachable: 'bg-red-700 text-white',
  other: 'bg-slate-500 text-white',
  unmarked: 'bg-orange-100 text-orange-900',
  scheduled: 'bg-blue-100 text-blue-900',
  cancelled: 'bg-slate-200 text-slate-600 line-through',
};

/** The colors of STATUS_SOLID as CSS values, for a day split between several statuses. */
const STATUS_COLOR: Record<LessonStatus, string> = {
  present: 'var(--color-green-600)',
  makeup: 'var(--color-violet-600)',
  supplementary: 'var(--color-cyan-700)',
  excused: 'var(--color-amber-500)',
  unreachable: 'var(--color-red-700)',
  other: 'var(--color-slate-500)',
  unmarked: 'var(--color-orange-100)',
  scheduled: 'var(--color-blue-100)',
  cancelled: 'var(--color-slate-200)',
};

/** Statuses whose color is light enough to need dark text on it. */
const DARK_TEXT = new Set<LessonStatus>(['excused', 'unmarked', 'scheduled', 'cancelled']);

/** Light colors of the same hues: status badges on lesson cards. */
export const STATUS_BADGE: Record<LessonStatus, string> = {
  present: 'bg-green-50 text-green-800',
  makeup: 'bg-violet-50 text-violet-800',
  supplementary: 'bg-cyan-50 text-cyan-800',
  excused: 'bg-amber-50 text-amber-900',
  unreachable: 'bg-red-50 text-red-800',
  other: 'bg-slate-100 text-slate-700',
  unmarked: 'bg-orange-50 text-orange-900',
  scheduled: 'bg-blue-50 text-blue-800',
  cancelled: 'bg-surface text-meta',
};

/**
 * The status name shown for one lesson. The center's own wording is kept (it can carry more,
 * e.g. "Học bù (còn nợ buổi này)"), except for a present lesson, which the app calls "Học chính".
 */
export const lessonLabel = (lesson: LookupLesson) =>
  (lesson.status !== 'present' && lesson.statusLabel) || STATUS_LABELS[lesson.status];

/** A lesson the teacher has already taken the register of. */
export const isMarked = ({ status }: LookupLesson) =>
  status !== 'scheduled' && status !== 'unmarked' && status !== 'cancelled';

/** The different statuses among one day's lessons, in display order. */
export function dayStatuses(lessons: LookupLesson[]) {
  return STATUS_ORDER.filter((status) => lessons.some((lesson) => lesson.status === status));
}

/** A day with several statuses: one equal slice per status, the first on the left. */
export function splitDay(statuses: LessonStatus[]) {
  const size = 100 / statuses.length;
  const slices = statuses.map(
    (status, i) => `${STATUS_COLOR[status]} ${i * size}% ${(i + 1) * size}%`
  );
  return {
    background: `conic-gradient(from 180deg, ${slices.join(', ')})`,
    className: statuses.some((status) => DARK_TEXT.has(status)) ? 'text-primary' : 'text-white',
  };
}

/** Lessons counted per status, in display order, leaving out statuses with none. */
export function countByStatus(lessons: LookupLesson[]) {
  const counts = new Map<LessonStatus, number>();
  for (const { status } of lessons) counts.set(status, (counts.get(status) ?? 0) + 1);
  return STATUS_ORDER.filter((status) => counts.has(status)).map(
    (status) => [status, counts.get(status)!] as const
  );
}
