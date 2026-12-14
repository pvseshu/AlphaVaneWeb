import { configureStore } from '@reduxjs/toolkit';
import { setupListeners } from '@reduxjs/toolkit/query';
import { api } from '../services/api';
import uiReducer from '../features/ui/uiSlice';
import watchlistReducer from '../features/watchlist/watchlistSlice';
import strategiesReducer from '../features/strategies/strategiesSlice';
import alertsReducer from '../features/alerts/alertsSlice';

export const store = configureStore({
  reducer: {
    [api.reducerPath]: api.reducer,
    ui: uiReducer,
    watchlist: watchlistReducer,
    strategies: strategiesReducer,
    alerts: alertsReducer,
  },
  middleware: (getDefault) => getDefault().concat(api.middleware),
});

setupListeners(store.dispatch);
