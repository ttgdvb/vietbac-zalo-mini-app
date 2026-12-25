import { useState } from 'react';
import { ImageViewer, Page } from 'zmp-ui';
import Header from '@/components/Header';
import page1 from '@/assets/about/gioi-thieu-1.jpg';
import page2 from '@/assets/about/gioi-thieu-2.jpg';
import page3 from '@/assets/about/gioi-thieu-3.jpg';
import page4 from '@/assets/about/gioi-thieu-4.jpg';
import page5 from '@/assets/about/gioi-thieu-5.jpg';
import page6 from '@/assets/about/gioi-thieu-6.jpg';
import page7 from '@/assets/about/gioi-thieu-7.jpg';
import page8 from '@/assets/about/gioi-thieu-8.jpg';

// The center's capability profile, page by page. Text on the pages is small, so a tap opens
// the page full screen where it can be zoomed.
const pages = [
  {
    src: page1,
    alt: 'Hồ sơ năng lực Hệ thống Giáo dục Chất lượng cao Việt Bắc. Hotline 0978 902 666.',
  },
  {
    src: page2,
    alt: 'Ban lãnh đạo hệ thống: Tổng Giám đốc thầy Khương Trọng Nghĩa và ba Phó Tổng Giám đốc, cùng thư ngỏ gửi phụ huynh và học sinh.',
  },
  {
    src: page3,
    alt: 'Sứ mệnh và tầm nhìn: cân bằng cơ hội học tập giữa các vùng miền; giai đoạn 2026–2036 phát triển tại ít nhất 10 tỉnh, thành phố.',
  },
  {
    src: page4,
    alt: 'Hơn 12 năm hình thành và phát triển từ năm 2014: gần 350 giáo viên, trên 2500 học sinh, gần 20 chi nhánh tại Phú Thọ, Thái Nguyên, Hà Nội và Vĩnh Phúc cũ.',
  },
  {
    src: page5,
    alt: 'Đội ngũ tâm huyết: Ban lãnh đạo và khối vận hành, Hội đồng chuyên môn và đào tạo, đội ngũ sư phạm và giáo viên.',
  },
  {
    src: page6,
    alt: 'Chương trình đào tạo: củng cố nền tảng, bồi dưỡng học sinh giỏi, luyện thi chuyển cấp và THPT Quốc gia.',
  },
  {
    src: page7,
    alt: 'Chương trình đào tạo: kỹ năng sống, hoạt động trải nghiệm và phát triển bản thân.',
  },
  {
    src: page8,
    alt: 'Chương trình đào tạo: hướng nghiệp, phát triển kỹ năng số và tiếp nhận sinh viên thực tập.',
  },
];

export default function AboutPage() {
  const [viewing, setViewing] = useState<number | null>(null);

  return (
    <Page className="bg-surface">
      <Header variant="back" title="Giới thiệu" />
      <div className="flex flex-col gap-3 p-3 pb-8">
        {pages.map((page, index) => (
          <button
            key={page.src}
            type="button"
            onClick={() => setViewing(index)}
            aria-label={`Xem trang ${index + 1} toàn màn hình`}
            className="block w-full overflow-hidden rounded-lg bg-white p-0 shadow-sm"
          >
            <img
              src={page.src}
              alt={page.alt}
              width={1080}
              height={1528}
              loading={index < 2 ? 'eager' : 'lazy'}
              className="block h-auto w-full"
            />
          </button>
        ))}
        <p className="text-center text-body-sm text-meta">Chạm vào trang để phóng to.</p>
      </div>
      <ImageViewer
        images={pages}
        activeIndex={viewing ?? 0}
        visible={viewing !== null}
        onClose={() => setViewing(null)}
      />
    </Page>
  );
}
