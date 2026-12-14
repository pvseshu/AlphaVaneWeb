import { createSlice } from '@reduxjs/toolkit';

let seq = 82;

/** Client-side alert state: user-composed rules plus global arm/mute switches. */
const alertsSlice = createSlice({
  name: 'alerts',
  initialState: { created: [], armed: true, mutedUntil: null },
  reducers: {
    addRule: {
      reducer(state, action) {
        state.created.unshift(action.payload);
      },
      prepare(rule) {
        seq += 1;
        return { payload: { ...rule, id: `ALT-0${seq}`, createdAt: new Date().toISOString() } };
      },
    },
    setArmed(state, action) {
      state.armed = action.payload;
    },
    muteFor(state, action) {
      state.mutedUntil = action.payload ? Date.now() + action.payload : null;
    },
  },
});

export const { addRule, setArmed, muteFor } = alertsSlice.actions;
export const selectAlerts = (s) => s.alerts;
export default alertsSlice.reducer;
