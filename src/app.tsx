import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { App, ZMPRouter, SnackbarProvider, BottomNavigation, useSnackbar } from 'zmp-ui';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { CSSTransition, TransitionGroup } from 'react-transition-group';
import { getRouteParams } from 'zmp-sdk';
import HomePage from '@/pages/HomePage';
import ShortcutsPage from '@/pages/ShortcutsPage';
import ConsultationPage from '@/pages/ConsultationPage';
import LookupPage, { type LookupSession } from '@/pages/LookupPage';
import AboutPage from '@/pages/AboutPage';
import NewsDetailPage from '@/pages/NewsDetailPage';
import { HomeNavIcon } from '@/components/CustomIcons';
import { centerOaId, openCenterChat } from '@/features/consultation/oa-chat';
import { navigateTab, getNavigationDirection } from '@/utils/navigation';
import Header from '@/components/Header';
import { PATHS, PATH_TO_TAB } from '@/constants/paths';

const queryClient = new QueryClient();

function LookupIcon({ active = false }: { active?: boolean }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      stroke={active ? '#0064f0' : '#a9adb2'}
      strokeWidth="2.4"
      strokeLinecap="round"
    >
      <circle cx="10" cy="10" r="7" />
      <path d="M15 15l6 6" />
    </svg>
  );
}

function ChatIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      stroke="#a9adb2"
      strokeWidth="2.2"
      strokeLinejoin="round"
    >
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4h0A1.5 1.5 0 0 1 4 14.5v-9Z" />
      <path d="M8.5 9.5h7M8.5 12.5h4" strokeLinecap="round" />
    </svg>
  );
}

const AnimatedRoutes: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [lookupSession, setLookupSession] = React.useState<LookupSession | null>(null);
  const sessionVersion = React.useRef(0);
  const checkedEntry = React.useRef(false);
  React.useEffect(() => {
    if (checkedEntry.current) return;
    checkedEntry.current = true;
    if (location.pathname !== PATHS.HOME) return;
    const params = new URLSearchParams(location.search);
    try {
      const entryParams = getRouteParams();
      for (const name of ['view', 'date', 'period']) {
        if (entryParams[name]) params.set(name, entryParams[name]);
      }
    } catch {
      // Browser development can use the URL query directly.
    }
    if (params.get('view') !== 'lookup') return;
    const lookupParams = new URLSearchParams();
    for (const name of ['date', 'period']) {
      const value = params.get(name);
      if (value) lookupParams.set(name, value);
    }
    const search = lookupParams.toString();
    navigate({ pathname: PATHS.LOOKUP, search: search ? `?${search}` : '' });
  }, [location.pathname, location.search, navigate]);
  const direction = getNavigationDirection();
  const activeTab = PATH_TO_TAB[location.pathname] || 'home';
  const showTabs =
    Boolean(PATH_TO_TAB[location.pathname]) &&
    !(location.pathname === PATHS.LOOKUP && new URLSearchParams(location.search).has('feedback'));

  const { openSnackbar } = useSnackbar();
  const handleTabChange = (key: string): void => {
    // "Nhắn tin" opens the OA conversation in Zalo instead of a page.
    if (key === 'chat') {
      openCenterChat().catch(() =>
        openSnackbar({
          text: 'Chưa mở được cuộc trò chuyện. Vui lòng thử lại trên Zalo.',
          type: 'error',
        })
      );
      return;
    }
    navigateTab(navigate, activeTab, key);
  };

  return (
    <div className="flex flex-col h-screen">
      {showTabs && <Header variant="logo" />}
      <TransitionGroup
        className={`page-transition-group flex-1 ${direction === 'forward' ? 'slide-forward' : 'slide-backward'}`}
      >
        <CSSTransition key={location.pathname} classNames="page" timeout={300}>
          <Routes location={location}>
            <Route path={PATHS.HOME} element={<HomePage />} />
            <Route path={PATHS.SHORTCUTS} element={<ShortcutsPage />} />
            <Route path={PATHS.ABOUT} element={<AboutPage />} />
            <Route path={PATHS.NEWS} element={<NewsDetailPage />} />
            <Route path={PATHS.CONSULTATION} element={<ConsultationPage />} />
            <Route
              path={PATHS.LOOKUP}
              element={
                <LookupPage
                  session={lookupSession}
                  onLogin={(token) =>
                    setLookupSession({ token, version: ++sessionVersion.current })
                  }
                  onLogout={() => setLookupSession(null)}
                />
              }
            />
            {/* Old or unknown links (template pages that were removed) open the home page. */}
            <Route path="*" element={<Navigate to={PATHS.HOME} replace />} />
          </Routes>
        </CSSTransition>
      </TransitionGroup>
      {!showTabs ? null : (
        <BottomNavigation fixed activeKey={activeTab} onChange={handleTabChange}>
          <BottomNavigation.Item
            key="home"
            label="Trang chủ"
            icon={<HomeNavIcon size={24} />}
            activeIcon={<HomeNavIcon active size={24} />}
          />
          <BottomNavigation.Item
            key="lookup"
            label="Tra cứu"
            icon={<LookupIcon />}
            activeIcon={<LookupIcon active />}
          />
          {centerOaId && (
            <BottomNavigation.Item key="chat" label="Nhắn tin với trung tâm" icon={<ChatIcon />} />
          )}
        </BottomNavigation>
      )}
    </div>
  );
};

const MyApp: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <App>
        <SnackbarProvider>
          <ZMPRouter>
            <AnimatedRoutes />
          </ZMPRouter>
        </SnackbarProvider>
      </App>
    </QueryClientProvider>
  );
};

export default MyApp;
