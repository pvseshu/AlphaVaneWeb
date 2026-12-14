import { useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { IS_DEMO } from '../../services/dataMode';
import { useGetSettingsQuery, useGetWatchlistQuery, useSaveSettingsMutation, useSaveWatchlistMutation } from '../../services/api';
import { selectWatchlist, setWatchlist } from '../../features/watchlist/watchlistSlice';
import { selectUi, setKillSwitch, setTradingMode } from '../../features/ui/uiSlice';

/**
 * Real mode only: loads the saved watchlist and settings from the API (Postgres) once, then saves
 * every change back. Demo mode keeps everything in the browser as before.
 */
function Sync() {
  const dispatch = useDispatch();
  const tickers = useSelector(selectWatchlist);
  const { tradingMode, killSwitchEngaged } = useSelector(selectUi);
  const wl = useGetWatchlistQuery();
  const st = useGetSettingsQuery();
  const [saveWatchlist] = useSaveWatchlistMutation();
  const [saveSettings] = useSaveSettingsMutation();
  const loaded = useRef({ wl: false, st: false });

  // 1) hydrate from the server (an empty server watchlist is seeded with the current one)
  useEffect(() => {
    if (!wl.data || loaded.current.wl) return;
    loaded.current.wl = true;
    if (wl.data.tickers.length) dispatch(setWatchlist(wl.data.tickers));
    else saveWatchlist(tickers);
  }, [wl.data, dispatch, saveWatchlist, tickers]);
  useEffect(() => {
    if (!st.data || loaded.current.st) return;
    loaded.current.st = true;
    if (st.data['ui.tradingMode']) dispatch(setTradingMode(st.data['ui.tradingMode']));
    if (typeof st.data['ui.killSwitchEngaged'] === 'boolean') dispatch(setKillSwitch(st.data['ui.killSwitchEngaged']));
  }, [st.data, dispatch]);

  // 2) save changes after hydration
  useEffect(() => {
    if (loaded.current.wl) saveWatchlist(tickers);
  }, [tickers, saveWatchlist]);
  useEffect(() => {
    if (loaded.current.st) saveSettings({ 'ui.tradingMode': tradingMode, 'ui.killSwitchEngaged': killSwitchEngaged });
  }, [tradingMode, killSwitchEngaged, saveSettings]);
  return null;
}

export default function RealDataSync() {
  return IS_DEMO ? null : <Sync />;
}
