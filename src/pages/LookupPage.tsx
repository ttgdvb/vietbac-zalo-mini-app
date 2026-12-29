import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getAccessToken, getPhoneNumber, getSetting, openPermissionSetting } from 'zmp-sdk';
import { Page } from 'zmp-ui';
import { useSearchParams } from 'react-router-dom';
import { callHotline } from '@/features/consultation/hotline';
import { centerOaId, openCenterChat } from '@/features/consultation/oa-chat';
import {
  branchTitle,
  Timetable,
  timetableBranch,
  timetableStats,
} from '@/features/lookup/Timetable';
import FeedbackPage from './FeedbackPage';
import { MonthCalendar } from '@/features/lookup/MonthCalendar';
import {
  countByStatus,
  isMarked,
  lessonLabel,
  STATUS_BADGE,
  STATUS_LABELS,
} from '@/features/lookup/lesson-status';
import {
  isExpiredLookupSession,
  isLookupConfigured,
  loadLookupClasses,
  loadLookupLessons,
  loadLookupStudents,
  lookupErrorMessage,
  lookupLogin,
  lookupLogout,
  type LookupLesson,
} from '@/features/lookup/lookup.api';
import {
  displayLookupDate,
  LOOKUP_PERIODS,
  lookupRange,
  moveLookupDate,
  parseLookupDate,
  todayAtCenter,
  type LookupPeriod,
} from '@/features/lookup/lookup-period';

export interface LookupSession {
  token: string;
  version: number;
}

interface LookupPageProps {
  session: LookupSession | null;
  onLogin: (token: string) => void;
  onLogout: () => void;
}

const actionClass =
  'min-h-11 rounded-xl border border-divider bg-white px-3 py-2 text-body-md font-medium text-primary';
/** Newest lessons first; upcoming ones follow, nearest first. */
function newestFirst(lessons: LookupLesson[]) {
  const today = todayAtCenter();
  const isUpcoming = ({ date, status }: LookupLesson) => date > today || status === 'scheduled';
  const byTime = (left: LookupLesson, right: LookupLesson) =>
    left.date.localeCompare(right.date) ||
    (left.startTime ?? '').localeCompare(right.startTime ?? '');
  return [
    ...lessons.filter((lesson) => !isUpcoming(lesson)).sort((left, right) => byTime(right, left)),
    ...lessons.filter(isUpcoming).sort(byTime),
  ];
}

function LookupLoginPanel({
  onLogin,
  initialMessage,
}: {
  onLogin: LookupPageProps['onLogin'];
  initialMessage: string | null;
}) {
  const [message, setMessage] = useState(initialMessage);
  const [pending, setPending] = useState(false);
  const [phonePermission, setPhonePermission] = useState<'allowed' | 'missing' | 'unknown'>();

  async function checkPhonePermission() {
    try {
      const { authSetting } = await getSetting();
      const allowed = authSetting['scope.userPhonenumber'];
      setPhonePermission(allowed === true ? 'allowed' : allowed === false ? 'missing' : 'unknown');
    } catch {
      setPhonePermission('unknown');
    }
  }

  async function managePhonePermission() {
    try {
      await openPermissionSetting();
      await checkPhonePermission();
    } catch {
      setMessage(
        'Chưa mở được cài đặt quyền. Vui lòng thử lại trong ứng dụng Zalo trên điện thoại.'
      );
    }
  }

  async function signIn() {
    setPending(true);
    setMessage(null);
    setPhonePermission(undefined);
    try {
      let credentials: { accessToken: string; phoneToken: string };
      try {
        const accessToken = await getAccessToken();
        if (!accessToken) {
          setMessage('Chưa lấy được phiên đăng nhập Zalo. Vui lòng mở lại Mini App.');
          return;
        }
        const { token: phoneToken } = await getPhoneNumber();
        if (!phoneToken) {
          await checkPhonePermission();
          setMessage('Vui lòng cho phép chia sẻ số điện thoại để tra cứu.');
          return;
        }
        setPhonePermission('allowed');
        credentials = { accessToken, phoneToken };
      } catch {
        await checkPhonePermission();
        setMessage('Chưa nhận được mã xác thực từ Zalo. Vui lòng thử lại trên điện thoại.');
        return;
      }
      const result = await lookupLogin(credentials.accessToken, credentials.phoneToken);
      if (result.status === 'authenticated' && result.token) {
        onLogin(result.token);
        return;
      }
      const messages = {
        phone_required: 'Vui lòng cho phép chia sẻ số điện thoại để tra cứu.',
        not_linked:
          'Chưa tìm thấy học sinh đang học có số liên hệ trùng với số Zalo này. Vui lòng gọi Trung tâm để kiểm tra hồ sơ.',
        link_review_required: 'Trung tâm cần kiểm tra lại các hồ sơ gắn với số này.',
      };
      setMessage(
        result.status in messages
          ? messages[result.status as keyof typeof messages]
          : 'Dịch vụ tra cứu trả về phản hồi không hợp lệ.'
      );
    } catch (error) {
      setMessage(
        isExpiredLookupSession(error)
          ? 'Số điện thoại chưa được xác minh. Vui lòng thực hiện lại trên Zalo.'
          : lookupErrorMessage(error)
      );
    } finally {
      setPending(false);
    }
  }

  async function contactCenter() {
    if (!centerOaId) return;
    try {
      await openCenterChat();
    } catch {
      setMessage('Chưa mở được cuộc trò chuyện. Vui lòng thử lại trên Zalo.');
    }
  }

  return (
    <section className="space-y-4 rounded-2xl bg-white p-5" aria-labelledby="lookup-login">
      <div>
        <h1 id="lookup-login" className="text-xl font-semibold text-primary">
          Con của tôi
        </h1>
        <p className="mt-2 text-body-md leading-relaxed text-meta">
          Dùng số điện thoại Zalo đã đăng ký trong hồ sơ của con để xem lịch học, điểm danh, điểm số
          và nhận xét. Nếu số này liên kết với nhiều con, bạn có thể chọn từng con.
        </p>
      </div>
      {!isLookupConfigured && (
        <p role="status" className="text-body-md text-meta">
          Dịch vụ tra cứu đang được cấu hình.
        </p>
      )}
      {message && (
        <p role="alert" className="rounded-xl bg-amber-50 p-3 text-body-md text-amber-900">
          {message}
        </p>
      )}
      <button
        type="button"
        className="min-h-11 w-full rounded-xl bg-brand px-4 py-2 text-body-lg font-medium text-white disabled:opacity-55"
        disabled={pending || !isLookupConfigured}
        onClick={() => void signIn()}
      >
        {pending ? 'Đang xác thực…' : 'Xác thực bằng Zalo'}
      </button>
      {phonePermission && (
        <div className="space-y-2 text-body-md">
          <button
            type="button"
            disabled={pending}
            className="min-h-11 w-full text-brand"
            onClick={checkPhonePermission}
          >
            Kiểm tra quyền chia sẻ số điện thoại
          </button>
          {phonePermission && (
            <p role="status" className="text-secondary">
              {phonePermission === 'allowed'
                ? 'Tài khoản Zalo này đã cho phép chia sẻ số điện thoại.'
                : phonePermission === 'missing'
                  ? 'Tài khoản Zalo này chưa cho phép chia sẻ số điện thoại.'
                  : 'Chưa xác định được quyền. Hãy mở Mini App trong Zalo trên điện thoại và chọn “Xác thực bằng Zalo”.'}
            </p>
          )}
          {phonePermission === 'missing' && (
            <button type="button" className={actionClass} onClick={managePhonePermission}>
              Mở cài đặt quyền Zalo
            </button>
          )}
        </div>
      )}
      {(message || !isLookupConfigured) && (
        <button type="button" className={`${actionClass} w-full`} onClick={callHotline}>
          Gọi Trung tâm · 0978 902 666
        </button>
      )}
      {centerOaId && (
        <button
          type="button"
          className={`${actionClass} w-full`}
          onClick={() => void contactCenter()}
        >
          Nhắn tin với Trung tâm
        </button>
      )}
    </section>
  );
}

const lessonWeekday = new Intl.DateTimeFormat('vi-VN', { weekday: 'long', timeZone: 'UTC' });

function LookupLessonList({ lessons }: { lessons: LookupLesson[] }) {
  return (
    <ul className="space-y-3">
      {lessons.map((lesson) => (
        <li key={lesson.id} className="rounded-xl border border-divider bg-white p-3">
          <div className="flex justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="wrap-break-word text-title-md font-semibold">
                  {lesson.subjectName}
                </h3>
                {lesson.classType === 'CATCHUP' && (
                  <span className="rounded bg-purple-50 px-2 py-1 text-body-sm text-purple-800">
                    Lớp học đuổi
                  </span>
                )}
              </div>
              {lesson.className && lesson.className !== lesson.subjectName && (
                <p className="text-body-sm text-meta">{lesson.className}</p>
              )}
              <p className="mt-1 text-body-md text-secondary">
                {lessonWeekday.format(new Date(lesson.date))},{' '}
                {displayLookupDate(lesson.date).slice(0, 5)}
                {lesson.startTime && ' · ' + lesson.startTime}
                {lesson.endTime && '–' + lesson.endTime}
              </p>
              {lesson.note && <p className="mt-1 text-body-sm text-meta">{lesson.note}</p>}
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              {lesson.score != null && (
                <span className="rounded bg-lime-50 px-2 py-1 text-body-lg font-semibold text-green-800">
                  Điểm {lesson.score}
                </span>
              )}
              <span className={`rounded px-2 py-1 text-body-sm ${STATUS_BADGE[lesson.status]}`}>
                {lessonLabel(lesson)}
              </span>
            </div>
          </div>
          {lesson.remark && (
            <p className="mt-2 rounded-lg bg-surface p-3 text-body-md wrap-break-word whitespace-pre-wrap">
              {lesson.remark}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}

function LookupSummary({ lessons }: { lessons: LookupLesson[] }) {
  const marked = lessons.filter(isMarked);
  const remarks = lessons.filter((lesson) => lesson.remark).length;
  return (
    <section className="rounded-2xl bg-white p-4" aria-labelledby="lookup-summary">
      <h2 id="lookup-summary" className="mb-3 text-title-md font-semibold text-primary">
        Tổng hợp
      </h2>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {[
          ['Buổi đã ghi nhận', marked.length] as const,
          ...countByStatus(marked).map(
            ([status, count]) => [STATUS_LABELS[status], count] as const
          ),
          ['Có nhận xét', remarks] as const,
        ].map(([label, count]) => (
          <div key={label} className="rounded-xl bg-surface-card p-3">
            <dt className="text-body-sm text-meta">{label}</dt>
            <dd className="mt-1 text-lg font-semibold text-primary">{count}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function StudentLookup({
  session,
  onExpired,
  onLogout,
}: {
  session: LookupSession;
  onExpired: () => void;
  onLogout: LookupPageProps['onLogout'];
}) {
  const [params, setParams] = useSearchParams();
  const [studentId, setStudentId] = useState('');
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [date, setDate] = useState(() => parseLookupDate(params.get('date')) || todayAtCenter());
  const [period, setPeriod] = useState<LookupPeriod>(() => {
    const initial = params.get('period');
    if (initial === 'day' || initial === 'week' || initial === 'month') return initial;
    return params.has('date') ? 'day' : 'month';
  });
  const students = useQuery({
    queryKey: ['lookup', session.version, 'students'],
    queryFn: ({ signal }) => loadLookupStudents(session.token, signal),
    retry: false,
    gcTime: 0,
  });
  const selected =
    students.data?.find(({ id }) => id === studentId) ??
    (params.has('feedback') ? undefined : students.data?.[0]);
  const classes = useQuery({
    queryKey: ['lookup', session.version, 'classes', selected?.id],
    queryFn: ({ signal }) => loadLookupClasses(session.token, selected!.id, signal),
    enabled: Boolean(selected) && !students.error,
    retry: false,
    gcTime: 0,
  });
  const { start, end } = lookupRange(date, period);
  const months = [...new Set([start.slice(0, 7), end.slice(0, 7)])].filter(
    (month) => parseLookupDate(`${month}-01`) !== null
  );
  const lessons = useQuery({
    queryKey: ['lookup', session.version, 'lessons', selected?.id, ...months],
    queryFn: ({ signal }) => loadLookupLessons(session.token, selected!.id, months, signal),
    enabled: Boolean(selected) && !students.error && months.length > 0,
    retry: false,
    gcTime: 0,
  });
  const sessionExpired =
    isExpiredLookupSession(students.error) ||
    isExpiredLookupSession(lessons.error) ||
    isExpiredLookupSession(classes.error);

  useEffect(() => {
    if (sessionExpired) onExpired();
  }, [sessionExpired, onExpired]);

  // Feedback opened from a shortcut or a reload has no student chosen yet. With one linked
  // student, use it; with several, return to the profile so the parent picks the right child.
  const feedbackWithoutStudent =
    params.has('feedback') &&
    Boolean(students.data?.length) &&
    !students.data!.some(({ id }) => id === studentId);
  const onlyStudentId = students.data?.length === 1 ? students.data[0].id : undefined;
  useEffect(() => {
    if (!feedbackWithoutStudent) return;
    if (onlyStudentId) {
      setStudentId(onlyStudentId);
      return;
    }
    const next = new URLSearchParams(params);
    next.delete('feedback');
    setParams(next, { replace: true });
  }, [feedbackWithoutStudent, onlyStudentId, params, setParams]);

  function signOut() {
    onLogout();
    void lookupLogout(session.token).catch(() => {});
  }

  if (sessionExpired) return null;
  if (students.isPending)
    return (
      <p role="status" className="p-4 text-meta">
        Đang tải hồ sơ học viên…
      </p>
    );
  if (students.error)
    return (
      <section className="space-y-3 rounded-2xl bg-white p-4">
        <p role="alert" className="text-body-md text-primary">
          {lookupErrorMessage(students.error)}
        </p>
        <button type="button" className={actionClass} onClick={() => void students.refetch()}>
          Tải lại hồ sơ
        </button>
        <button type="button" className={actionClass} onClick={signOut}>
          Đăng xuất
        </button>
      </section>
    );
  if (feedbackWithoutStudent) return null;
  if (!selected)
    return (
      <section className="space-y-3 rounded-2xl bg-white p-4">
        <p role="status">Chưa có học viên liên kết với tài khoản này.</p>
        <button type="button" className={actionClass} onClick={signOut}>
          Đăng xuất
        </button>
      </section>
    );
  const timetableBranchName = timetableBranch(selected.branchName, classes.data ?? []);

  if (params.has('feedback')) {
    return (
      <FeedbackPage
        key={selected.id}
        student={selected}
        classes={classes.data ?? []}
        loading={classes.isPending}
        error={classes.isError}
        retry={() => void classes.refetch()}
      />
    );
  }

  const visibleLessons = (lessons.data ?? []).filter(
    (lesson) => lesson.date >= start && lesson.date <= end
  );
  const subjects = [...new Set(visibleLessons.map((lesson) => lesson.subjectName))].join(', ');
  const details = newestFirst(
    selectedDay ? visibleLessons.filter((lesson) => lesson.date === selectedDay) : visibleLessons
  );
  return (
    <>
      <section className="rounded-2xl bg-white p-4" aria-labelledby="lookup-student">
        <div className="flex items-center justify-between gap-3">
          <h1 id="lookup-student" className="text-lg font-semibold text-primary">
            Con của tôi
          </h1>
          <button
            type="button"
            className="min-h-11 shrink-0 px-1 text-body-md font-medium text-brand"
            onClick={signOut}
          >
            Đăng xuất
          </button>
        </div>
        {students.data!.length > 1 ? (
          <select
            aria-label="Chọn học viên"
            value={selected.id}
            onChange={(event) => {
              setSelectedDay(null);
              setStudentId(event.target.value);
            }}
            className={`${actionClass} mt-1 w-full`}
          >
            {students.data!.map(({ id, name, code }) => (
              <option key={id} value={id}>
                {name} · {code}
              </option>
            ))}
          </select>
        ) : (
          <p className="mt-1 text-title-md font-medium text-primary">{selected.name}</p>
        )}
        <p className="mt-2 text-body-sm text-meta">
          Khối {selected.gradeLevel}
          {subjects && ` · ${subjects}`}
          {selected.branchName && ` · ${selected.branchName}`}
          {students.data!.length === 1 && ` · ${selected.code}`}
        </p>
        <button
          type="button"
          className="mt-3 flex min-h-11 w-full items-center justify-between rounded-xl bg-blue-50 px-3 font-medium text-brand"
          onClick={() => {
            const next = new URLSearchParams(params);
            setStudentId(selected.id);
            next.set('feedback', '1');
            setParams(next);
          }}
        >
          Góp ý / Phản ánh <span aria-hidden="true">›</span>
        </button>
      </section>
      <details key={selected.id} open className="group rounded-2xl bg-white p-4">
        <summary className="flex cursor-pointer list-none flex-wrap items-center gap-2 text-title-md font-semibold text-primary [&::-webkit-details-marker]:hidden">
          <span
            aria-hidden="true"
            className="text-body-sm transition-transform group-open:rotate-90"
          >
            ▶
          </span>
          <span>
            Thời khóa biểu
            {timetableBranchName && ' - ' + branchTitle(timetableBranchName)}
          </span>
          {classes.data && classes.data.length > 0 && (
            <span className="ml-auto rounded-md bg-surface-card px-2 py-1 text-body-sm font-normal text-secondary">
              {timetableStats(classes.data)}
            </span>
          )}
        </summary>
        {classes.isPending ? (
          <p role="status" className="mt-3 text-body-md text-meta">
            Đang tải thời khóa biểu…
          </p>
        ) : classes.isError ? (
          <div role="alert" className="mt-3 space-y-2 text-body-md">
            <p>{lookupErrorMessage(classes.error)}</p>
            <button type="button" className={actionClass} onClick={() => void classes.refetch()}>
              Tải lại thời khóa biểu
            </button>
          </div>
        ) : (
          <Timetable classes={classes.data} branchName={timetableBranchName} />
        )}
      </details>
      <section className="space-y-3 rounded-2xl bg-white p-4" aria-label="Khoảng tra cứu">
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-surface-card p-1">
          {(Object.keys(LOOKUP_PERIODS) as LookupPeriod[]).map((choice) => (
            <button
              key={choice}
              type="button"
              aria-pressed={choice === period}
              onClick={() => {
                if (selectedDay) setDate(selectedDay);
                setSelectedDay(null);
                setPeriod(choice);
              }}
              className={`min-h-11 rounded-lg px-1 text-body-sm font-medium sm:text-body-md ${choice === period ? 'bg-white text-brand shadow-sm' : 'text-meta'}`}
            >
              {LOOKUP_PERIODS[choice]}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2">
          <button
            type="button"
            aria-label="Khoảng thời gian trước"
            className={actionClass}
            disabled={!parseLookupDate(moveLookupDate(date, period, -1))}
            onClick={() => {
              setSelectedDay(null);
              setDate(moveLookupDate(date, period, -1));
            }}
          >
            ‹
          </button>
          {period === 'month' ? (
            <h2 className="text-center text-title-md font-semibold">
              Tháng {Number(start.slice(5, 7))}/{start.slice(0, 4)}
            </h2>
          ) : (
            <input
              type="date"
              aria-label="Chọn ngày tra cứu"
              value={date}
              min="1900-01-01"
              max="2199-12-31"
              onChange={(event) => {
                const nextDate = parseLookupDate(event.target.value);
                if (nextDate) setDate(nextDate);
              }}
              className={`${actionClass} min-w-0 text-center`}
            />
          )}
          <button
            type="button"
            aria-label="Khoảng thời gian tiếp theo"
            className={actionClass}
            disabled={!parseLookupDate(moveLookupDate(date, period, 1))}
            onClick={() => {
              setSelectedDay(null);
              setDate(moveLookupDate(date, period, 1));
            }}
          >
            ›
          </button>
        </div>
        {period === 'month' && lessons.isSuccess && (
          <MonthCalendar
            date={date}
            lessons={visibleLessons}
            selectedDay={selectedDay}
            onSelect={setSelectedDay}
          />
        )}
        {period === 'week' && (
          <p className="text-center text-body-sm text-meta">
            {displayLookupDate(start)} – {displayLookupDate(end)}
          </p>
        )}
      </section>
      {lessons.isPending ? (
        <p role="status" className="rounded-2xl bg-white p-4 text-body-md text-meta">
          Đang tải dữ liệu học tập…
        </p>
      ) : lessons.error ? (
        <section className="space-y-3 rounded-2xl bg-white p-4">
          <p role="alert" className="text-body-md">
            {lookupErrorMessage(lessons.error)}
          </p>
          <button type="button" className={actionClass} onClick={() => void lessons.refetch()}>
            Tải lại
          </button>
        </section>
      ) : details.length ? (
        <>
          {period === 'week' && <LookupSummary lessons={details} />}
          <LookupLessonList lessons={details} />
        </>
      ) : (
        <p role="status" className="rounded-2xl bg-white p-4 text-body-md text-meta">
          {selectedDay
            ? `Không có buổi học ngày ${displayLookupDate(selectedDay)}.`
            : 'Chưa có buổi học trong khoảng thời gian này.'}
        </p>
      )}
    </>
  );
}

export default function LookupPage({ session, onLogin, onLogout }: LookupPageProps) {
  const [params, setParams] = useSearchParams();
  const [expiredMessage, setExpiredMessage] = useState<string | null>(null);
  useEffect(() => {
    if (!session && params.has('feedback')) {
      const next = new URLSearchParams(params);
      next.delete('feedback');
      setParams(next, { replace: true });
    }
  }, [session, params, setParams]);
  function expireSession() {
    setExpiredMessage('Phiên xác thực đã hết hạn. Vui lòng xác thực lại bằng Zalo.');
    onLogout();
  }

  return (
    <Page className="bg-surface">
      <main
        className={
          params.has('feedback')
            ? 'mx-auto max-w-2xl'
            : 'mx-auto max-w-2xl space-y-3 px-4 pb-24 pt-4'
        }
      >
        {session ? (
          <StudentLookup
            key={session.version}
            session={session}
            onExpired={expireSession}
            onLogout={onLogout}
          />
        ) : (
          <LookupLoginPanel
            initialMessage={expiredMessage}
            onLogin={(token) => {
              setExpiredMessage(null);
              onLogin(token);
            }}
          />
        )}
      </main>
    </Page>
  );
}
