import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  tickers: ['TSLA', 'MSFT', 'AMD'],
};

const watchlistSlice = createSlice({
  name: 'watchlist',
  initialState,
  reducers: {
    setWatchlist(state, action) {
      state.tickers = action.payload.map((t) => t.toUpperCase());
    },
    toggleWatch(state, action) {
      const t = action.payload.toUpperCase();
      state.tickers = state.tickers.includes(t) ? state.tickers.filter((x) => x !== t) : [...state.tickers, t];
    },
  },
});

export const { toggleWatch, setWatchlist } = watchlistSlice.actions;
export const selectWatchlist = (state) => state.watchlist.tickers;
export const selectIsWatched = (ticker) => (state) => state.watchlist.tickers.includes(ticker?.toUpperCase());
export default watchlistSlice.reducer;
