import React from 'react';
import { Page } from 'zmp-ui';
import { useNavigate } from 'react-router-dom';
import Header from '@/components/Header';
import { FEEDBACK_PATH, PATHS } from '@/constants/paths';
import { callHotline } from '@/features/consultation/hotline';
import { navigateForward } from '@/utils/navigation';

import { MENU_ICONS } from '@/constants/menu-icons';

interface ShortcutItem {
  id: number;
  title: string;
  icon: string;
  path?: string;
  action?: () => void;
}

const shortcuts: ShortcutItem[] = [
  { id: 1, title: 'Hotline', icon: MENU_ICONS.consultation, action: callHotline },
  { id: 5, title: 'Đăng ký học', icon: MENU_ICONS.register, path: PATHS.CONSULTATION },
  { id: 7, title: 'Góp ý / Phản ánh', icon: MENU_ICONS.feedback, path: FEEDBACK_PATH },
  { id: 2, title: 'Tra cứu', icon: MENU_ICONS.lookup, path: PATHS.LOOKUP },
];

const ShortcutsPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <Page className="bg-surface">
      <Header variant="back" title="Tất cả" />

      {/* Grid content */}
      <div className="p-4">
        <div className="bg-white rounded-xl py-4 px-2">
          <div className="grid grid-cols-3 gap-x-1 gap-y-4">
            {shortcuts.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={item.action ?? (() => item.path && navigateForward(navigate, item.path))}
                className="flex min-w-0 flex-col items-center gap-2 border-0 bg-transparent px-0.5 py-0 cursor-pointer"
              >
                <div className="w-13 h-13 min-w-13 rounded-xl bg-icon-bg flex items-center justify-center">
                  <img src={item.icon} alt="" className="size-10 object-contain" />
                </div>
                <span className="text-body-sm text-primary text-center leading-4">
                  {item.title}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </Page>
  );
};

export default ShortcutsPage;
