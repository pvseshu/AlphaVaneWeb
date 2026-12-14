import { createSlice } from '@reduxjs/toolkit';

export const MAX_COMPARE = 3;

const strategiesSlice = createSlice({
  name: 'strategies',
  initialState: { pinned: [], compare: [] },
  reducers: {
    togglePin(state, action) {
      const id = action.payload;
      state.pinned = state.pinned.includes(id) ? state.pinned.filter((x) => x !== id) : [...state.pinned, id];
    },
    toggleCompare(state, action) {
      const id = action.payload;
      if (state.compare.includes(id)) state.compare = state.compare.filter((x) => x !== id);
      else if (state.compare.length < MAX_COMPARE) state.compare.push(id);
    },
    setCompare(state, action) {
      state.compare = action.payload.slice(0, MAX_COMPARE);
    },
  },
});

export const { togglePin, toggleCompare, setCompare } = strategiesSlice.actions;
export const selectPinned = (s) => s.strategies.pinned;
export const selectCompare = (s) => s.strategies.compare;
export default strategiesSlice.reducer;
