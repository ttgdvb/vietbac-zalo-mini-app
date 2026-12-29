import axios from 'axios';

export interface LookupStudent {
  id: string;
  name: string;
  code: string;
  gradeLevel: number;
  branchName: string | null;
}

export interface LookupClass {
  enrollmentId: number;
  className: string;
  subjectName: string | null;
  branchName: string | null;
  type: 'MAIN' | 'CATCHUP';
  /** The center's name for the class type, e.g. "Lớp chính". */
  typeLabel?: string;
  startsOn: string;
  schedule: {
    weekday: number;
    shiftName: string;
    startTime: string;
    endTime: string;
    startsOn: string;
    endedOn: string | null;
    mathTopic: 'ALGEBRA' | 'GEOMETRY' | null;
  }[];
  moves: {
    fromDate: string;
    fromStartTime: string;
    toDate: string;
    toStartTime: string;
    toEndTime: string;
  }[];
}

export interface LookupLesson {
  id: string;
  date: string;
  startTime: string | null;
  endTime: string | null;
  subjectName: string;
  className: string | null;
  classType?: string | null;
  status:
    | 'present'
    | 'makeup'
    | 'supplementary'
    | 'excused'
    | 'unreachable'
    | 'other'
    | 'unmarked'
    | 'scheduled'
    | 'cancelled';
  /** Short status name from the center (e.g. "Vắng phép"); counted in summaries. */
  statusLabel?: string;
  /** Detail of this one lesson (e.g. "đã bù 18:30 03/12"); never counted. */
  note?: string | null;
  score: number | null;
  remark: string | null;
}

type LoginResponse =
  | { status: 'authenticated'; token: string }
  | { status: 'not_linked' | 'link_review_required' };

// Official Mini App API of the center backend: docs/zalo-mini-app-api.md in the backend repo.
const apiOrigin =
  import.meta.env.VITE_PARENT_API_BASE_URL?.trim() || import.meta.env.VITE_API_BASE_URL?.trim();
export const isLookupConfigured = Boolean(apiOrigin);
const parentApi = axios.create({
  baseURL: apiOrigin ? apiOrigin.replace(/\/+$/, '') + '/api/app/v1' : undefined,
  timeout: 20000,
});

const auth = (token: string) => ({ Authorization: `Bearer ${token}` });
const errorCode = (error: unknown) =>
  axios.isAxiosError<{ error?: { code?: string } }>(error)
    ? error.response?.data?.error?.code
    : undefined;

export async function lookupLogin(accessToken: string, phoneToken: string): Promise<LoginResponse> {
  try {
    const { data } = await parentApi.post<{ token: string }>('/auth/zalo', {
      accessToken,
      phoneToken,
    });
    overviews.clear();
    return { status: 'authenticated', token: data.token };
  } catch (error) {
    if (errorCode(error) === 'APP_PHONE_NOT_FOUND') return { status: 'not_linked' };
    if (errorCode(error) === 'APP_TOO_MANY_STUDENTS') return { status: 'link_review_required' };
    throw error;
  }
}

/** The server keeps no session: signing out only forgets the token. */
export async function lookupLogout(_token: string) {
  overviews.clear();
}

const feedbackUrl = import.meta.env.VITE_CENTER_WEB_APP_URL?.trim();
export const hasFeedbackEndpoint = Boolean(feedbackUrl);

/** Sends straight to the Google Apps Script web app, like consultation registrations. */
export async function sendFeedback(input: {
  requestId: string;
  /** "Nguyễn Văn A (HS000012)": the "Học sinh" column of the sheet. */
  student: string;
  branch: string;
  className: string;
  content: string;
}) {
  if (!feedbackUrl) throw new Error('Feedback endpoint is missing.');
  const { data } = await axios.post<{ ok?: boolean }>(feedbackUrl, JSON.stringify(input), {
    // A simple CORS request avoids an OPTIONS preflight on Apps Script.
    headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
    timeout: 25000,
  });
  if (data?.ok !== true) throw new Error('Feedback receipt missing');
}

interface ApiStudent {
  id: number;
  code: string;
  fullName: string;
  gradeLevel: number;
  branchName: string | null;
}

interface ApiClass {
  name: string;
  subject: string | null;
  branchName: string | null;
  type: 'MAIN' | 'CATCHUP';
  typeLabel?: string;
  startsOn: string | null;
  weeklySchedule: {
    weekday: number;
    startTime: string;
    endTime: string;
    topic: string | null;
  }[];
}

interface ApiEntryBase {
  startTime: string;
  endTime: string;
  className: string;
  subject: string | null;
  classType: 'MAIN' | 'CATCHUP';
  topic: string | null;
}

type ApiEntry =
  | (ApiEntryBase & {
      kind: 'marked';
      sessionId: number;
      status: string;
      statusLabel: string;
      score: number | null;
      remark: string | null;
      makeupNote: string | null;
    })
  | (ApiEntryBase & { kind: 'planned'; held: boolean; note: string | null });

interface Overview {
  month: string;
  today: string;
  maxMonth: string;
  students: (ApiStudent & {
    classes: ApiClass[];
    days: { date: string; entries: ApiEntry[] }[];
  })[];
}

// One overview answers students, classes and lessons of a month: share it between them
// for a short while, so a "Tải lại" a minute later still reads fresh data.
const overviews = new Map<string, { at: number; data: Promise<Overview> }>();
const OVERVIEW_TTL_MS = 60_000;

function loadOverview(token: string, month?: string) {
  const key = token + '|' + (month ?? 'current');
  const cached = overviews.get(key);
  if (cached && Date.now() - cached.at < OVERVIEW_TTL_MS) return cached.data;
  const data = parentApi
    .get<Overview>('/portal/overview', { params: month ? { month } : {}, headers: auth(token) })
    .then((response) => response.data);
  data.catch(() => overviews.delete(key));
  overviews.set(key, { at: Date.now(), data });
  return data;
}

function overviewStudent(overview: Overview, studentId: string) {
  return overview.students.find(({ id }) => String(id) === studentId);
}

const NO_DATE = '1900-01-01';
const mathTopics: Record<string, 'ALGEBRA' | 'GEOMETRY'> = {
  'Đại số': 'ALGEBRA',
  'Hình học': 'GEOMETRY',
};

export async function loadLookupStudents(token: string, _signal?: AbortSignal) {
  const overview = await loadOverview(token);
  return overview.students.map(
    ({ id, code, fullName, gradeLevel, branchName }): LookupStudent => ({
      id: String(id),
      name: fullName,
      code,
      gradeLevel,
      branchName,
    })
  );
}

export async function loadLookupClasses(token: string, studentId: string, _signal?: AbortSignal) {
  const student = overviewStudent(await loadOverview(token), studentId);
  return (student?.classes ?? []).map(
    (item, index): LookupClass => ({
      enrollmentId: index + 1,
      className: item.name,
      subjectName: item.subject,
      branchName: item.branchName,
      type: item.type,
      typeLabel: item.typeLabel,
      startsOn: item.startsOn ?? NO_DATE,
      schedule: item.weeklySchedule.map((slot) => ({
        weekday: slot.weekday,
        shiftName: '',
        startTime: slot.startTime,
        endTime: slot.endTime,
        startsOn: NO_DATE,
        endedOn: null,
        mathTopic: (slot.topic && mathTopics[slot.topic]) || null,
      })),
      moves: [],
    })
  );
}

const markedStatus: Record<string, LookupLesson['status']> = {
  PRESENT: 'present',
  MAKEUP: 'makeup',
  SUPPLEMENTARY: 'supplementary',
  EXCUSED: 'excused',
  UNREACHABLE: 'unreachable',
};

function toLesson(date: string, today: string, entry: ApiEntry): LookupLesson {
  const common = {
    date,
    startTime: entry.startTime,
    endTime: entry.endTime,
    subjectName: entry.subject ?? entry.className,
    className: entry.className,
    classType: entry.classType,
  };
  if (entry.kind === 'marked') {
    const status = markedStatus[entry.status] ?? 'other';
    return {
      ...common,
      id: 'session-' + entry.sessionId,
      status,
      statusLabel: entry.statusLabel,
      note: entry.makeupNote,
      score: entry.score,
      remark: entry.remark,
    };
  }
  const status = !entry.held ? 'cancelled' : date < today ? 'unmarked' : 'scheduled';
  return {
    ...common,
    id: ['plan', date, entry.startTime, entry.className].join('-'),
    status,
    note: entry.note,
    score: null,
    remark: null,
  };
}

export async function loadLookupLessons(
  token: string,
  studentId: string,
  months: string[],
  _signal?: AbortSignal
) {
  const { maxMonth } = await loadOverview(token);
  const batches = await Promise.all(
    months
      .filter((month) => month <= maxMonth)
      .map(async (month) => {
        const overview = await loadOverview(token, month);
        const student = overviewStudent(overview, studentId);
        return (student?.days ?? []).flatMap((day) =>
          day.entries.map((entry) => toLesson(day.date, overview.today, entry))
        );
      })
  );
  return batches.flat();
}

export const isExpiredLookupSession = (error: unknown) =>
  axios.isAxiosError(error) && error.response?.status === 401;

export function lookupErrorMessage(error: unknown) {
  if (axios.isAxiosError(error)) {
    switch (error.response?.status) {
      case 401:
        return 'Phiên xác thực đã hết hạn. Vui lòng xác thực lại bằng Zalo.';
      case 400:
        if (errorCode(error) === 'ZALO_PHONE_UNVERIFIED')
          return 'Chưa xác thực được số điện thoại Zalo. Vui lòng bấm Xác thực bằng Zalo lại.';
        break;
      case 429:
        return 'Bạn thao tác quá nhiều lần. Vui lòng thử lại sau ít phút.';
      case 403:
        return 'Yêu cầu tra cứu chưa được cấp quyền. Vui lòng liên hệ Trung tâm.';
      case 404:
      case 503:
        if (errorCode(error) === 'ZALO_SERVER_REFUSED' || errorCode(error) === 'APP_DISABLED')
          return 'Dịch vụ tra cứu đang được cấu hình. Vui lòng liên hệ Trung tâm.';
        return 'Dịch vụ tra cứu đang tạm thời không khả dụng. Vui lòng thử lại sau.';
    }
  }
  return 'Chưa kết nối được với dịch vụ tra cứu. Vui lòng thử lại.';
}
