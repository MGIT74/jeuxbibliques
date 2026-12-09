// The same neutral surfaces and lime accent as the web experience.
const light = {
  ink: '#17181d', inkLight: '#363840', inkDark: '#0b0b0d',
  parchment: '#f5f5f1', parchmentDim: '#e9e9e3', surface: '#ffffff', border: '#deded8',
  muted: '#62636b', inverseSurface: '#1b1b22', inverseText: '#ffffff',
  gold: '#c9ed91', goldBright: '#d8faac', goldDim: '#416522', accentText: '#19250e',
  lapis: '#315aac', coral: '#de685a', green: '#277a4d', red: '#b63e32',
};
export type Palette = typeof light;
export const colors = light;
export const palettes: Record<'light' | 'dark', Palette> = {
  light,
  dark: {
    ink: '#f5f5f7', inkLight: '#d2d2db', inkDark: '#0b0b0d',
    parchment: '#0b0b0d', parchmentDim: '#222228', surface: '#16161b', border: '#303038',
    muted: '#a8a8b2', inverseSurface: '#222228', inverseText: '#f5f5f7',
    gold: '#d5f8a4', goldBright: '#d8faac', goldDim: '#d5f8a4', accentText: '#19250e',
    lapis: '#a4c5ff', coral: '#ff9384', green: '#82dda9', red: '#ff9384',
  },
};
export const fonts = {
  display: 'Manrope_700Bold',
  displayBold: 'Manrope_700Bold',
  body: 'Manrope_500Medium',
  bodyBold: 'Manrope_700Bold',
};
export const radius = { tile: 20, button: 24 };
