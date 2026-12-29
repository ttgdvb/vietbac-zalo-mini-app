import { useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '@/components/Header';
import { navigateBack } from '@/utils/navigation';
import { todayAtCenter } from '@/features/lookup/lookup-period';
import {
  hasFeedbackEndpoint,
  sendFeedback,
  type LookupClass,
  type LookupStudent,
} from '@/features/lookup/lookup.api';

interface Props {
  student: LookupStudent;
  classes: LookupClass[];
  loading: boolean;
  error: boolean;
  retry: () => void;
}

export default function FeedbackPage({ student, classes, loading, error, retry }: Props) {
  const navigate = useNavigate();
  const [enrollment, setEnrollment] = useState('');
  const [content, setContent] = useState('');
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  const [message, setMessage] = useState('');
  const busy = useRef(false);
  const requestId = useRef('');
  const today = todayAtCenter();
  const options = classes.filter(
    (item) => item.startsOn <= today && item.branchName && item.className
  );
  const selected =
    options.length === 1
      ? options[0]
      : options.find((item) => String(item.enrollmentId) === enrollment);
  const ready = selected && !loading && !error && content.trim() && !pending;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!ready || !selected || busy.current || sent) return;
    busy.current = true;
    setPending(true);
    setMessage('');
    try {
      if (!requestId.current)
        requestId.current = Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) =>
          n.toString(16).padStart(2, '0')
        ).join('');
      await sendFeedback({
        requestId: requestId.current,
        student: `${student.name} (${student.code})`,
        branch: selected.branchName!,
        className: selected.className,
        content: content.trim(),
      });
      setSent(true);
    } catch {
      setMessage(
        hasFeedbackEndpoint
          ? 'Chưa xác nhận được phản ánh. Bạn có thể bấm gửi lại.'
          : 'Trung tâm chưa kết nối bảng nhận phản ánh. Vui lòng thử lại sau.'
      );
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  return (
    <>
      <Header variant="back" title="Góp ý / Phản ánh" />
      <div className="p-4">
        {sent ? (
          <section className="space-y-4 rounded-2xl bg-white p-5">
            <h1 role="status" className="text-title-lg font-semibold">
              Trung tâm đã nhận phản ánh của bạn.
            </h1>
            <button
              type="button"
              className="min-h-11 font-medium text-brand"
              onClick={() => navigateBack(navigate)}
            >
              Quay lại hồ sơ
            </button>
          </section>
        ) : (
          <form onSubmit={submit} className="space-y-4 rounded-2xl bg-white p-4 text-body-md">
            <h1 className="text-title-lg font-semibold">{student.name}</h1>
            {loading ? (
              <p role="status">Đang tải lớp học…</p>
            ) : error ? (
              <button type="button" onClick={retry} className="text-brand">
                Chưa tải được lớp. Bấm để thử lại.
              </button>
            ) : !options.length ? (
              <p role="status">Chưa tìm thấy lớp đang học có thông tin cơ sở.</p>
            ) : (
              <>
                <label className="grid gap-2 font-medium">
                  Lớp của học sinh
                  {options.length === 1 ? (
                    <span className="font-normal">{selected?.className}</span>
                  ) : (
                    <select
                      required
                      value={enrollment}
                      disabled={pending}
                      onChange={(event) => {
                        setEnrollment(event.target.value);
                        setMessage('');
                        requestId.current = '';
                      }}
                      className="min-h-11 w-full rounded-lg border border-divider bg-white px-2 font-normal"
                    >
                      <option value="">Chọn lớp liên quan</option>
                      {options.map((item) => (
                        <option key={item.enrollmentId} value={item.enrollmentId}>
                          {item.className} ({item.type === 'MAIN' ? 'lớp chính' : 'học đuổi'}) –{' '}
                          {item.branchName}
                        </option>
                      ))}
                    </select>
                  )}
                </label>
                <div className="flex justify-between gap-2 rounded-lg bg-surface p-3">
                  <span>Cơ sở</span>
                  <strong>{selected?.branchName ?? 'Chọn lớp để xem'}</strong>
                </div>
              </>
            )}
            <label className="grid gap-2 font-medium">
              Nội dung phản ánh
              <textarea
                required
                rows={6}
                maxLength={2000}
                readOnly={pending}
                value={content}
                onChange={(event) => {
                  setContent(event.target.value);
                  setMessage('');
                  // The retry key belongs to one payload: an edited report is a new report.
                  requestId.current = '';
                }}
                placeholder="Nhập ý kiến hoặc vấn đề bạn muốn trung tâm hỗ trợ…"
                className="w-full rounded-xl border border-divider p-3 text-base font-normal focus:outline-brand"
              />
              <span className="text-right text-body-sm font-normal text-meta">
                {content.length}/2000
              </span>
            </label>
            <p className="text-body-sm text-meta">
              Trung tâm nhận ngày giờ gửi, cơ sở, lớp và nội dung bạn nhập.
            </p>
            {message && (
              <p role="alert" className="text-red-700">
                {message}
              </p>
            )}
            <button
              type="submit"
              disabled={!ready}
              className="min-h-12 w-full rounded-xl bg-brand font-medium text-white disabled:opacity-50"
            >
              {pending ? 'Đang gửi…' : 'Gửi phản ánh'}
            </button>
          </form>
        )}
      </div>
    </>
  );
}
