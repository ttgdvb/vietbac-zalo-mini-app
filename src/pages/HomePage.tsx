import React from 'react';
import { Page, Icon } from 'zmp-ui';
import { configAppView, showOAWidget } from 'zmp-sdk';
import { useNavigate } from 'react-router-dom';
import { navigateForward } from '@/utils/navigation';
import { FEEDBACK_PATH, PATHS } from '@/constants/paths';
import { callHotline } from '@/features/consultation/hotline';
import { formatPostDate, useWebsitePosts } from '@/features/home/website-posts';

import { MENU_ICONS } from '@/constants/menu-icons';
import vietBacBanner from '@/assets/viet-bac-banner.jpg';
import itemLogo from '@/assets/viet-bac-logo.png';

type MenuItem = {
  id: number;
  label: string;
  icon: string;
} & ({ path: string } | { action: () => void });

const menuItems: MenuItem[] = [
  { id: 1, label: 'Hotline', icon: MENU_ICONS.consultation, action: callHotline },
  { id: 2, label: 'Đăng ký học', icon: MENU_ICONS.register, path: PATHS.CONSULTATION },
  { id: 3, label: 'Góp ý / Phản ánh', icon: MENU_ICONS.feedback, path: FEEDBACK_PATH },
  { id: 6, label: 'Tất cả', icon: MENU_ICONS.all, path: PATHS.SHORTCUTS },
];

const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const posts = useWebsitePosts();
  const news = posts.data ?? [];
  const postsLoading = posts.isPending;

  React.useEffect(() => {
    configAppView({
      headerColor: '#ffffff',
      headerTextColor: 'black',
      actionBar: { hide: true },
    }).catch(() => {});
  }, []);

  React.useEffect(() => {
    void showOAWidget({
      id: 'oaWidget',
      guidingText: 'Quan tâm OA để nhận các chương trình đặc quyền ưu đãi',
      color: '#0068FF',
      paddingTop: '12px',
      paddingBottom: '12px',
      paddingLeft: '16px',
      paddingRight: '16px',
      fontFamily: 'Roboto',
      fontSize: '15px',
      lineHeight: '20px',
    }).catch(() => {});
  }, []);

  return (
    <Page className="bg-surface">
      {/* Content */}
      <div className="px-4 pt-3 pb-20 flex flex-col gap-3">
        {/* Banner */}
        <h1 className="m-0">
          <img
            src={vietBacBanner}
            alt="Trung tâm Giáo dục Việt Bắc – Bồi dưỡng các môn học và kỹ năng sống cho tất cả các khối lớp. Hotline 0978 902 666"
            width={1080}
            height={535}
            className="block h-auto w-full rounded-lg"
          />
        </h1>

        {/* Search Bar */}
        <div className="flex flex-row items-center py-2 pl-4 pr-2 gap-2 bg-white rounded-[30px]">
          <Icon icon="zi-search" size={24} style={{ color: '#a9adb2', flexShrink: 0 }} />
          <input
            type="text"
            placeholder="Tìm nội dung"
            className="flex-1 border-none outline-none bg-transparent text-body-lg text-primary p-0 placeholder:text-icon"
          />
        </div>

        {/* Tác vụ: mọi lối tắt ở một chỗ */}
        <nav
          aria-label="Tác vụ"
          className="grid grid-cols-4 gap-x-1 gap-y-4 rounded-lg bg-white px-1 py-4"
        >
          {menuItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={'action' in item ? item.action : () => navigateForward(navigate, item.path)}
              className="flex min-w-0 cursor-pointer flex-col items-center gap-2"
            >
              <span className="flex size-11 items-center justify-center rounded-xl bg-icon-bg">
                <img src={item.icon} alt="" className="size-8 object-contain" />
              </span>
              <span className="text-body-sm text-secondary text-center leading-4">
                {item.label}
              </span>
            </button>
          ))}
        </nav>

        {/* OA Widget */}
        <div id="oaWidget" />

        {/* Giới thiệu */}
        <button
          type="button"
          onClick={() => navigateForward(navigate, PATHS.ABOUT)}
          className="flex w-full items-center gap-3 rounded-xl bg-white px-3 py-4 text-left cursor-pointer"
        >
          <img src={MENU_ICONS.about} alt="" className="size-8 shrink-0 object-contain" />
          <span className="flex flex-col gap-1 flex-1 min-w-0">
            <span className="font-medium text-body-lg text-dark leading-5">Giới thiệu</span>
            <span className="text-body-md text-meta leading-4.5 truncate">
              Thông tin về trung tâm
            </span>
          </span>
          <Icon icon="zi-chevron-right" size={16} style={{ color: '#999', flexShrink: 0 }} />
        </button>

        {/* Tin tức: bài viết mới nhất trên website WordPress của trung tâm */}
        <section className="flex flex-col gap-3" aria-labelledby="home-news">
          <div className="flex flex-row justify-between items-center px-1">
            <h2 id="home-news" className="m-0 text-title-md font-medium text-secondary">
              Tin tức
            </h2>
          </div>
          {news.length > 0 ? (
            news.slice(0, 5).map((post) => (
              <button
                type="button"
                key={post.id}
                onClick={() => navigateForward(navigate, `${PATHS.NEWS}?id=${post.id}`)}
                className="bg-white rounded-lg p-4 flex flex-row gap-4 items-center cursor-pointer text-left"
              >
                {post.thumb ? (
                  <img
                    src={post.thumb}
                    alt=""
                    loading="lazy"
                    className="size-20.5 rounded-lg bg-[#f0f0f0] shrink-0 object-cover"
                  />
                ) : (
                  <img src={itemLogo} alt="" className="size-20.5 shrink-0 object-contain" />
                )}
                <span className="flex-1 flex flex-col gap-2 min-w-0">
                  <span className="font-medium text-body-md text-secondary leading-4.5 line-clamp-2">
                    {post.title}
                  </span>
                  {post.description && (
                    <span className="text-body-sm text-muted line-clamp-2">{post.description}</span>
                  )}
                  {post.date && (
                    <span className="text-caption text-meta">{formatPostDate(post.date)}</span>
                  )}
                </span>
              </button>
            ))
          ) : postsLoading ? (
            [0, 1, 2].map((key) => (
              <div
                key={key}
                aria-hidden="true"
                className="bg-white rounded-lg p-4 flex flex-row gap-4 items-center animate-pulse"
              >
                <div className="size-20.5 rounded-lg bg-[#f0f0f0] shrink-0" />
                <div className="flex-1 flex flex-col gap-2">
                  <div className="h-4 rounded bg-[#f0f0f0]" />
                  <div className="h-4 w-2/3 rounded bg-[#f0f0f0]" />
                </div>
              </div>
            ))
          ) : (
            // No OA posts reachable: introduce the center instead of leaving a gap.
            <div className="bg-white rounded-lg p-4 flex flex-col gap-3">
              <div className="flex flex-row gap-3 items-center">
                <img src={itemLogo} alt="" className="size-12 shrink-0 object-contain" />
                <p className="m-0 text-body-md text-secondary">
                  Tin tức và hoạt động mới của Trung tâm Việt Bắc sẽ hiện ở đây.
                </p>
              </div>
              <div className="flex flex-row gap-2">
                <button
                  type="button"
                  onClick={() => navigateForward(navigate, PATHS.CONSULTATION)}
                  className="min-h-11 flex-1 rounded-xl bg-brand px-3 font-medium text-white"
                >
                  Đăng ký tư vấn
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </Page>
  );
};

export default HomePage;
