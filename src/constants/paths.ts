export const PATHS = {
  HOME: '/',
  SHORTCUTS: '/shortcuts',
  ABOUT: '/about',
  CONSULTATION: '/consultation',
  LOOKUP: '/lookup',
  NEWS: '/news',
} as const;

/** The feedback form in the parent profile (Tra cứu → Góp ý / Phản ánh). */
export const FEEDBACK_PATH = `${PATHS.LOOKUP}?feedback=1`;

export const TAB_PATHS: Record<string, string> = {
  home: PATHS.HOME,
  lookup: PATHS.LOOKUP,
};

export const PATH_TO_TAB: Record<string, string> = {
  [PATHS.HOME]: 'home',
  [PATHS.LOOKUP]: 'lookup',
};
