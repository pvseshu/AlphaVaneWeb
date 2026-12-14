import { createSlice } from '@reduxjs/toolkit';
import { DEFAULT_SCHEME, LIGHT_SCHEMES, SCHEME_STORAGE_KEY } from './schemes';

export const THEME_STORAGE_KEY = 'alphavane-theme';

// index.html applies the saved theme before first paint; read the same value here.
const savedTheme = () => {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
};

const savedScheme = () => {
  try {
    const s = localStorage.getItem(SCHEME_STORAGE_KEY);
    return LIGHT_SCHEMES.some((x) => x.id === s) ? s : DEFAULT_SCHEME;
  } catch {
    return DEFAULT_SCHEME;
  }
};

const initialState = {
  theme: savedTheme(), // 'dark' | 'light'
  scheme: savedScheme(), // light-mode colour scheme id (see schemes.js)
  sidebarCollapsed: false,
  tradingMode: 'paper', // 'paper' | 'live'
  killSwitchEngaged: false,
  killSwitchDialogOpen: false,
  toasts: [],
};

let toastSeq = 0;

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    toggleTheme(state) {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
    },
    setScheme(state, action) {
      state.scheme = action.payload;
    },
    toggleSidebar(state) {
      state.sidebarCollapsed = !state.sidebarCollapsed;
    },
    setTradingMode(state, action) {
      state.tradingMode = action.payload;
    },
    openKillSwitchDialog(state) {
      state.killSwitchDialogOpen = true;
    },
    closeKillSwitchDialog(state) {
      state.killSwitchDialogOpen = false;
    },
    setKillSwitch(state, action) {
      state.killSwitchEngaged = action.payload;
      state.killSwitchDialogOpen = false;
    },
    pushToast: {
      reducer(state, action) {
        state.toasts.push(action.payload);
      },
      prepare(message, tone = 'info') {
        return { payload: { id: ++toastSeq, message, tone } };
      },
    },
    dismissToast(state, action) {
      state.toasts = state.toasts.filter((t) => t.id !== action.payload);
    },
  },
});

export const {
  toggleTheme,
  setScheme,
  toggleSidebar,
  setTradingMode,
  openKillSwitchDialog,
  closeKillSwitchDialog,
  setKillSwitch,
  pushToast,
  dismissToast,
} = uiSlice.actions;

export const selectUi = (state) => state.ui;
export const selectTheme = (state) => state.ui.theme;
export const selectScheme = (state) => state.ui.scheme;
export default uiSlice.reducer;
