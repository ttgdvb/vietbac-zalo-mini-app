import React from 'react';
import { useNavigate } from 'react-router-dom';
import { navigateBack } from '@/utils/navigation';
import centerLogo from '@/assets/viet-bac-logo-header.png';
import appConfig from '../../app-config.json';

type HeaderProps = { variant: 'logo' } | { variant: 'back'; title: string };

const Header: React.FC<HeaderProps> = (props) => {
  const navigate = useNavigate();

  return (
    <div className="z-10 bg-white">
      {props.variant === 'logo' ? (
        <div className="flex items-center gap-2 min-h-12 px-3 py-1">
          <img src={centerLogo} alt="" className="size-8 object-contain shrink-0" />
          <span className="font-semibold text-title-lg text-primary leading-tight">
            {appConfig.app.title}
          </span>
        </div>
      ) : (
        <div className="flex items-center gap-2 h-11 px-2">
          <button
            type="button"
            aria-label="Quay lại"
            className="flex items-center justify-center w-10 h-10 cursor-pointer text-primary"
            onClick={() => navigateBack(navigate)}
          >
            <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path
                d="M20 12H4m7-7-7 7 7 7"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <span className="font-medium text-title-lg text-primary">{props.title}</span>
        </div>
      )}
      <div className="h-px bg-divider" />
    </div>
  );
};

export default Header;
