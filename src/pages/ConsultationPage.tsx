import React from 'react';
import { Page } from 'zmp-ui';
import Header from '@/components/Header';
import administrativeDivisions from '@/features/consultation/administrative-divisions.json';
import {
  ConsultationEndpointVersionError,
  hasConsultationEndpoint,
  sendConsultation,
} from '@/features/consultation/consultation.api';

const GRADES = ['Tiền tiểu học', ...Array.from({ length: 12 }, (_, index) => `Lớp ${index + 1}`)];

// Danh mục DMDVHC của Cục Thống kê tại ngày 19/11/2026.
const divisionNameOrder = new Intl.Collator('vi', { numeric: true });
const divisionPrefix = /^(Thành phố|Tỉnh|Xã|Phường|Đặc khu) /i;
const sortDivisions = <T extends { name: string }>(divisions: T[]): T[] =>
  [...divisions].sort((first, second) =>
    divisionNameOrder.compare(
      first.name.replace(divisionPrefix, ''),
      second.name.replace(divisionPrefix, '')
    )
  );
const PROVINCES = sortDivisions(administrativeDivisions);

const labelClass = 'grid min-w-0 gap-1.5 text-body-md font-medium text-dark';
const controlClass =
  'min-h-11 w-full min-w-0 rounded-lg border border-divider bg-white px-3 text-base font-normal text-primary placeholder:text-meta focus:border-brand focus:outline-2 focus:outline-brand';
const selectClass = `${controlClass} invalid:text-meta disabled:bg-surface disabled:text-meta`;

type SubmissionStatus = { kind: 'error' | 'success'; message: string };

const ConsultationPage: React.FC = () => {
  const [provinceCode, setProvinceCode] = React.useState('');
  const [status, setStatus] = React.useState<SubmissionStatus>();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const pending = React.useRef(false);
  const lastRequest = React.useRef<{ values: string; id: string }>();
  const province = PROVINCES.find((item) => item.code === provinceCode);
  const wards = province ? sortDivisions(province.wards) : [];

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending.current) return;

    const form = event.currentTarget;
    const formData = new FormData(form);
    const value = (name: string) => String(formData.get(name) ?? '').trim();
    const ward = wards.find((item) => item.code === value('wardCode'));
    const request = {
      fullName: value('fullName'),
      phone: value('phone').replace(/[\s().-]/g, ''),
      grade: value('grade'),
      school: value('school'),
      province: province?.name ?? '',
      ward: ward?.name ?? '',
      subject: value('subject'),
    };

    if (Object.values(request).some((field) => !field)) {
      setStatus({ kind: 'error', message: 'Vui lòng điền đầy đủ thông tin đăng ký.' });
      return;
    }
    if (!/^\+?\d{9,15}$/.test(request.phone)) {
      setStatus({ kind: 'error', message: 'Vui lòng nhập số điện thoại hợp lệ.' });
      form.querySelector<HTMLInputElement>('input[name="phone"]')?.focus();
      return;
    }
    if (!hasConsultationEndpoint) {
      setStatus({ kind: 'error', message: 'Chưa kết nối nơi nhận đăng ký. Vui lòng thử lại sau.' });
      return;
    }

    pending.current = true;
    setIsSubmitting(true);
    setStatus(undefined);

    try {
      const values = JSON.stringify(request);
      if (lastRequest.current?.values !== values) {
        const bytes = window.crypto.getRandomValues(new Uint8Array(16));
        const id = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
        lastRequest.current = { values, id };
      }

      await sendConsultation({ ...request, requestId: lastRequest.current.id });
      lastRequest.current = undefined;
      form.reset();
      setProvinceCode('');
      setStatus({ kind: 'success', message: 'Trung tâm đã nhận đăng ký tư vấn của bạn.' });
    } catch (error) {
      const message =
        error instanceof ConsultationEndpointVersionError
          ? 'Hệ thống nhận đăng ký đang chờ cập nhật để lưu số điện thoại. Vui lòng thử lại sau.'
          : 'Chưa xác nhận được đăng ký. Bạn có thể bấm gửi lại.';
      setStatus({ kind: 'error', message });
    } finally {
      pending.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <Page className="bg-surface flex h-screen flex-col overflow-hidden">
      <Header variant="back" title="Đăng ký tư vấn học" />

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        <form
          className="mx-auto flex max-w-xl flex-col gap-4 rounded-xl bg-white p-4"
          onSubmit={handleSubmit}
          aria-busy={isSubmitting}
        >
          <label className={labelClass}>
            Họ và tên
            <input
              className={controlClass}
              name="fullName"
              autoComplete="name"
              placeholder="Nhập họ và tên học sinh"
              maxLength={120}
              readOnly={isSubmitting}
              required
            />
          </label>

          <label className={labelClass}>
            Số điện thoại
            <input
              className={controlClass}
              type="tel"
              name="phone"
              autoComplete="tel"
              placeholder="Nhập số điện thoại liên hệ"
              maxLength={32}
              readOnly={isSubmitting}
              required
            />
          </label>

          <label className={labelClass}>
            Lớp
            <select
              className={selectClass}
              name="grade"
              defaultValue=""
              disabled={isSubmitting}
              required
            >
              <option value="" disabled>
                Chọn lớp
              </option>
              {GRADES.map((grade) => (
                <option key={grade} value={grade}>
                  {grade}
                </option>
              ))}
            </select>
          </label>

          <label className={labelClass}>
            Trường đang học
            <input
              className={controlClass}
              name="school"
              placeholder="Tên trường hoặc Chưa đi học"
              maxLength={180}
              readOnly={isSubmitting}
              required
            />
          </label>

          <fieldset className="grid min-w-0 gap-3 rounded-lg border border-divider px-3 pb-3 pt-2">
            <legend className="px-1 text-body-md font-medium text-dark">Địa chỉ</legend>
            <label className={labelClass}>
              Tỉnh/thành phố
              <select
                className={selectClass}
                name="provinceCode"
                value={provinceCode}
                onChange={(event) => setProvinceCode(event.target.value)}
                disabled={isSubmitting}
                required
              >
                <option value="" disabled>
                  Chọn tỉnh/thành phố
                </option>
                {PROVINCES.map(({ code, name }) => (
                  <option key={code} value={code}>
                    {name}
                  </option>
                ))}
              </select>
            </label>

            <label className={labelClass}>
              Xã/phường/đặc khu
              <select
                key={provinceCode}
                className={selectClass}
                name="wardCode"
                defaultValue=""
                disabled={!province || isSubmitting}
                required
              >
                <option value="" disabled>
                  {province ? 'Chọn xã/phường/đặc khu' : 'Chọn tỉnh trước'}
                </option>
                {wards.map(({ code, name }) => (
                  <option key={code} value={code}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          </fieldset>

          <label className={labelClass}>
            Môn đăng ký
            <input
              className={controlClass}
              name="subject"
              placeholder="Nhập môn muốn học"
              maxLength={160}
              readOnly={isSubmitting}
              required
            />
          </label>

          <div className="grid gap-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="min-h-11 w-full cursor-pointer rounded-full border-0 bg-brand px-4 text-body-lg font-semibold text-white disabled:cursor-wait disabled:opacity-60"
            >
              {isSubmitting ? 'Đang gửi…' : 'Gửi đăng ký'}
            </button>
            {status && (
              <p
                role={status.kind === 'error' ? 'alert' : 'status'}
                className={`m-0 text-center text-body-sm ${status.kind === 'error' ? 'text-red-700' : 'text-green-700'}`}
              >
                {status.message}
              </p>
            )}
          </div>
        </form>
      </div>
    </Page>
  );
};

export default ConsultationPage;
