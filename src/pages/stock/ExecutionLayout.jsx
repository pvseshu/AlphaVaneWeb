import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import Icon from '../../components/common/Icon';
import TickerLogo from '../../components/common/TickerLogo';
import { useSubmitOrderMutation } from '../../services/api';
import { routeOrder } from '../../services/routeOrder';
import { pushToast, selectUi } from '../../features/ui/uiSlice';
import { selectIsWatched, toggleWatch } from '../../features/watchlist/watchlistSlice';
import { TEXT } from '../../utils/tones';
import SmartMoneyPanel from './SmartMoneyPanel';
import { YieldChip } from '../home/DividendsBlock';
import { IS_DEMO } from '../../services/dataMode';
import { cx } from '../../utils/cx';

const OVERLAY_CHIP = {
  primary: ['text-primary', 'bg-primary'],
  up: ['text-secondary', 'bg-secondary'],
  tertiary: ['text-tertiary', 'bg-tertiary'],
  muted: ['text-on-surface-variant', 'bg-outline'],
};
const VOL_BAR = {
  down: 'bg-tertiary-container/60',
  up70: 'bg-secondary/70',
  up80: 'bg-secondary/80',
  upFull: 'bg-secondary',
};
const FACTOR = {
  up: { bar: 'bg-secondary', value: 'text-secondary', label: 'text-on-surface' },
  primary: { bar: 'bg-primary', value: 'text-primary', label: 'text-on-surface' },
  muted: { bar: 'bg-on-surface-variant', value: 'text-on-surface-variant', label: 'text-on-surface' },
  risk: { bar: 'bg-tertiary-container', value: 'text-tertiary', label: 'text-outline' },
};
const ANNOTATION_BORDER = { primary: 'border-primary/40', up: 'border-secondary/40' };
const BULL = '#45fda3';
const BEAR = '#ff5261';

function Header({ s }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const watched = useSelector(selectIsWatched(s.ticker));
  const btn = 'px-space-sm py-1.5 rounded bg-surface-container-high hover:bg-surface-bright font-label-md text-label-md flex items-center gap-1 transition-colors';
  return (
    <div className="flex flex-col bg-surface-container-low p-space-md rounded-lg space-y-space-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-space-xs font-label-sm text-label-sm text-outline">
          <Link to="/" className="hover:text-on-surface">Workspaces &amp; Engine</Link>
          <span>/</span>
          <Link to="/signals" className="hover:text-on-surface">Stocks</Link>
          <span>/</span>
          <span className="text-on-surface font-semibold">{s.ticker} — {s.name} · {s.exchange}</span>
        </div>
        <div className="flex items-center gap-space-sm font-data-mono-sm text-data-mono-sm">
          <span className="flex items-center gap-1 text-secondary">
            <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-pulse" />
            {s.feed.label}
          </span>
          <span className="text-outline">·</span>
          <span className="text-outline">{s.feed.session}</span>
          <span className="px-space-xs py-0.5 rounded bg-surface-container-high text-primary font-bold">{s.feed.asset}</span>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-space-md pt-space-xs">
        <div className="flex items-center gap-space-md">
          <TickerLogo key={s.ticker} ticker={s.ticker} size={48} />
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-space-sm">
              <h1 className="font-headline-lg text-headline-lg font-bold text-on-surface tracking-tight">{s.ticker}</h1>
              <span className="font-label-md text-label-md text-on-surface-variant font-medium">{s.name}</span>
              <span className="px-space-xs py-0.5 rounded bg-secondary-container/20 text-secondary font-data-mono-sm text-data-mono-sm font-semibold">{s.rating}</span>
              <span className="px-space-xs py-0.5 rounded bg-surface-container-high text-primary font-data-mono-sm text-data-mono-sm">{s.rsRank}</span>
              {!IS_DEMO && <YieldChip ticker={s.ticker} name={s.name} />}
            </div>
            <div className="flex items-center gap-space-md font-data-mono-sm text-data-mono-sm text-on-surface-variant">
              {s.facts.map((f, i) => (
                <span key={f.label} className="contents">
                  {i > 0 && <span>·</span>}
                  <span>
                    {f.label}: <strong className="text-on-surface">{f.value}</strong>
                  </span>
                </span>
              ))}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-space-lg">
          <div className="flex flex-col text-right">
            <div className="flex items-baseline justify-end gap-space-sm">
              <span className="font-data-mono-lg text-[1.75rem] font-bold text-on-surface tracking-tight leading-none">${s.quote.price.toFixed(2)}</span>
              <span className={cx('font-data-mono-md text-data-mono-md font-bold flex items-center', s.quote.up ? 'text-secondary' : 'text-error')}>
                <Icon name={s.quote.up ? 'arrow_upward' : 'arrow_downward'} className="text-[16px]" />
                {s.quote.change}
              </span>
            </div>
            <div className="flex items-center justify-end gap-space-xs font-data-mono-sm text-data-mono-sm text-outline mt-1">
              <span>POST-MKT:</span>
              <span className="text-on-surface font-semibold">{s.quote.post.price}</span>
              <span className="text-secondary font-medium">{s.quote.post.change}</span>
              <span>·</span>
              <span>VWAP:</span>
              <span className="text-primary font-semibold">{s.quote.vwap}</span>
            </div>
          </div>
          <div className="flex items-center gap-space-xs">
            <button type="button" onClick={() => dispatch(toggleWatch(s.ticker))} className={cx(btn, watched ? 'text-primary' : 'text-on-surface')} title="Watchlist">
              <Icon name="star" className="text-[16px]" fill={watched} />
              <span>{watched ? 'Watching' : 'Watch'}</span>
            </button>
            <button type="button" onClick={() => navigate('/compare')} className={cx(btn, 'text-on-surface')} title="Compare against SPY/MSFT">
              <Icon name="compare_arrows" className="text-[16px]" />
              <span>Compare</span>
            </button>
            <button type="button" onClick={() => navigate(`/strategy-lab?ticker=${s.ticker}`)} className={cx(btn, 'text-primary')} title="Backtest in Lab">
              <Icon name="biotech" className="text-[16px]" />
              <span>Lab Test</span>
            </button>
            <button type="button" onClick={() => navigate('/auto-trade')} className="px-space-md py-1.5 rounded bg-primary text-on-primary font-label-md text-label-md font-bold flex items-center gap-1 hover:bg-primary-fixed-dim transition-colors shadow-sm">
              <Icon name="bolt" className="text-[16px]" />
              <span>Deploy Rule</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function KpiStrip({ kpis }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-space-gutter">
      {kpis.map((k) => (
        <div key={k.label} className="bg-surface-container-low p-space-md rounded-lg flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="font-label-sm text-label-sm text-outline uppercase tracking-wider">{k.label}</span>
            <Icon name={k.icon} className={cx('text-[16px]', TEXT[k.iconTone ?? 'neutral'])} />
          </div>
          <div className="mt-2 flex items-baseline gap-space-xs">
            <span className={cx('font-data-mono-lg text-data-mono-lg font-bold', TEXT[k.valueTone])}>{k.value}</span>
            <span className={cx('font-data-mono-sm text-data-mono-sm', TEXT[k.unitTone])}>{k.unit}</span>
          </div>
          <div className="mt-1 flex items-center justify-between text-outline font-data-mono-sm text-data-mono-sm">
            {k.foot.map((f) => (
              <span key={f.text} className={cx(f.tone && TEXT[f.tone], f.tone === 'up' && 'font-medium')}>{f.text}</span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function PriceChart({ chart, volume, macd }) {
  const [tf, setTf] = useState(chart.defaultTimeframe);
  const [hidden, setHidden] = useState(new Set());
  const toggle = (k) => setHidden((h) => { const n = new Set(h); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  const show = (k) => !hidden.has(k);
  const [lx, lt, lb, ly, lh] = chart.lastCandle;

  return (
    <div className="lg:col-span-8 flex flex-col bg-surface-container-low p-space-md rounded-lg space-y-space-sm">
      <div className="flex flex-wrap items-center justify-between gap-space-sm pb-space-xs">
        <div className="flex items-center bg-surface-container-lowest rounded p-0.5">
          {chart.timeframes.map((t) => (
            <button key={t} type="button" onClick={() => setTf(t)} className={cx('px-space-sm py-1 font-label-sm text-label-sm rounded', t === tf ? 'bg-surface-container-high text-primary font-bold shadow-sm' : 'text-outline hover:text-on-surface')}>
              {t}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-space-xs font-data-mono-sm text-data-mono-sm">
          {chart.overlays.map((o) => (
            <button key={o.key} type="button" onClick={() => toggle(o.key)} className={cx('px-1.5 py-0.5 rounded bg-surface-container-high flex items-center gap-1', OVERLAY_CHIP[o.tone][0], !show(o.key) && 'opacity-40 line-through')}>
              <span className={cx('w-2 h-0.5 inline-block', OVERLAY_CHIP[o.tone][1])} /> {o.label}
            </button>
          ))}
          <button type="button" className="p-1 rounded bg-surface-container-high hover:bg-surface-bright text-on-surface">
            <Icon name="tune" className="text-[16px]" />
          </button>
        </div>
      </div>
      <div className="relative w-full h-[360px] bg-surface-container-lowest rounded overflow-hidden flex flex-col justify-between p-space-sm select-none">
        <div className="absolute inset-0 flex flex-col justify-between pointer-events-none opacity-20">
          {Array.from({ length: 6 }, (_, i) => <div key={i} className="w-full h-px bg-outline" />)}
        </div>
        <div className="absolute inset-0 flex justify-between pointer-events-none opacity-15">
          {Array.from({ length: 6 }, (_, i) => <div key={i} className="h-full w-px bg-outline" />)}
        </div>
        <div className="absolute top-2 right-2 flex flex-col items-end gap-5 font-data-mono-sm text-data-mono-sm text-outline z-10 pointer-events-none">
          {chart.yLabels.map((y) => (
            <span key={y.text} className={cx(y.kind === 'last' && 'text-secondary font-bold bg-surface-container-high/80 px-1 rounded', y.kind === 'vwap' && 'text-primary font-semibold')}>{y.text}</span>
          ))}
        </div>
        <svg className="w-full h-full z-0 overflow-visible" preserveAspectRatio="none" viewBox="0 0 1000 340">
          <defs>
            <linearGradient id="vwapBand" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#aec6ff" stopOpacity="0.15" />
              <stop offset="100%" stopColor="#aec6ff" stopOpacity="0.01" />
            </linearGradient>
          </defs>
          {show('sma200') && <path d={chart.paths.sma200} fill="none" stroke="#ffb3b3" strokeDasharray="4 4" strokeWidth="1.5" />}
          {show('avwap') && <path d={chart.paths.vwapBand} fill="url(#vwapBand)" opacity="0.4" />}
          {show('avwap') && <path d={chart.paths.avwap} fill="none" stroke="#8c909f" strokeWidth="1.5" />}
          {show('ema21') && <path d={chart.paths.ema21} fill="none" stroke="#45fda3" strokeWidth="1.8" />}
          {show('ema9') && <path d={chart.paths.ema9} fill="none" stroke="#aec6ff" strokeWidth="2" />}
          {chart.candles.map(([x, top, bottom, y, h, up]) => (
            <g key={x} stroke={up ? BULL : BEAR} strokeWidth="1.5">
              <line x1={x} x2={x} y1={top} y2={bottom} />
              <rect fill={up ? BULL : BEAR} height={h} width="8" x={x - 4} y={y} />
            </g>
          ))}
          <g stroke={BULL} strokeWidth="2">
            <line x1={lx} x2={lx} y1={lt} y2={lb} />
            <rect className="animate-pulse" fill={BULL} height={lh} width="9" x={lx - 4.5} y={ly} />
          </g>
          <line stroke="#aec6ff" strokeDasharray="2 2" strokeWidth="1" x1="0" x2="1000" y1={chart.crosshair.y} y2={chart.crosshair.y} />
          <line stroke="#aec6ff" strokeDasharray="2 2" strokeWidth="1" x1={chart.crosshair.x} x2={chart.crosshair.x} y1="0" y2="340" />
        </svg>
        {chart.annotations.map((a) => (
          <div key={a.label} style={{ left: a.left, top: a.top }} className={cx('absolute bg-surface-container-high/90 border rounded px-space-xs py-0.5 text-on-surface font-label-sm text-label-sm shadow pointer-events-none hidden md:flex items-center gap-1', ANNOTATION_BORDER[a.tone])}>
            {a.dot && <span className="w-1.5 h-1.5 rounded-full bg-secondary" />}
            {a.icon && <Icon name={a.icon} className="text-[12px] text-secondary" />}
            <span>{a.label}</span>
          </div>
        ))}
        <div className="flex justify-between font-data-mono-sm text-data-mono-sm text-outline pt-space-xs border-t border-surface-container">
          {chart.xLabels.map((x, i) => (
            <span key={x} className={cx(i === chart.xLabels.length - 1 && 'text-on-surface font-bold')}>{x}</span>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-space-gutter pt-space-xs">
        <div className="bg-surface-container-lowest p-space-sm rounded flex flex-col justify-between h-28">
          <div className="flex items-center justify-between font-data-mono-sm text-data-mono-sm">
            <span className="text-outline uppercase">VOL / 20-DAY RVOL</span>
            <span className="text-on-surface font-semibold">{volume.headline}</span>
          </div>
          <div className="flex items-end gap-1 h-16 w-full pt-1">
            {volume.bars.map(([h, kind], i) => (
              <div key={i} style={{ height: `${h}%` }} className={cx('flex-1 rounded-t-sm', VOL_BAR[kind])} />
            ))}
          </div>
          <div className="flex justify-between font-data-mono-sm text-data-mono-sm text-outline text-[12px]">
            <span>{volume.ma}</span>
            <span className="text-secondary font-medium">{volume.bias}</span>
          </div>
        </div>
        <div className="bg-surface-container-lowest p-space-sm rounded flex flex-col justify-between h-28">
          <div className="flex items-center justify-between font-data-mono-sm text-data-mono-sm">
            <div className="flex items-center gap-space-xs">
              <span className="text-outline uppercase">MACD (12, 26, 9)</span>
              <span className="text-primary font-bold">D: {macd.d}</span>
              <span className="text-tertiary-fixed font-medium">S: {macd.s}</span>
            </div>
            <span className="text-secondary font-bold font-data-mono-sm text-data-mono-sm">HIST {macd.hist}</span>
          </div>
          <div className="relative w-full h-14 overflow-hidden">
            <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 200 60">
              <line stroke="#2c3543" strokeWidth="1" x1="0" x2="200" y1="30" y2="30" />
              {macd.bars.map(([x, y, h, up]) => (
                <rect key={x} fill={up ? BULL : BEAR} height={h} width="5" x={x} y={y} />
              ))}
              <path d={macd.dPath} fill="none" stroke="#aec6ff" strokeWidth="1.8" />
              <path d={macd.sPath} fill="none" stroke="#ffb3b3" strokeWidth="1.4" />
            </svg>
          </div>
          <div className="flex justify-between font-data-mono-sm text-data-mono-sm text-outline text-[12px]">
            <span className="text-secondary font-medium">{macd.note}</span>
            <span>{macd.relative}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function ExecutionDock({ s }) {
  const dispatch = useDispatch();
  const { tradingMode, killSwitchEngaged } = useSelector(selectUi);
  const [submitOrder, { isLoading }] = useSubmitOrderMutation();
  const [side, setSide] = useState('BUY');
  const [type, setType] = useState('LIMIT');
  const [price, setPrice] = useState(String(s.dock.limit));
  const [shares, setShares] = useState(String(s.dock.shares));
  const [alloc, setAlloc] = useState(100);

  const qty = parseInt(shares, 10) || 0;
  const px = type === 'MKT' ? s.quote.price : parseFloat(price) || 0;
  const notional = (qty * px).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const setPct = (p) => {
    setAlloc(p);
    setShares(String(Math.round((s.dock.maxShares * p) / 100)));
  };

  const submit = async () => {
    if (killSwitchEngaged) {
      dispatch(pushToast('Order rejected - global kill switch engaged', 'down'));
      return;
    }
    await routeOrder(submitOrder, { ticker: s.ticker, side, type, qty, price: px, mode: tradingMode }, dispatch, `${tradingMode === 'paper' ? 'Paper' : 'LIVE'} ${side} ${qty} ${s.ticker} @ ${type === 'MKT' ? 'MKT' : `$${px.toFixed(2)}`} routed`, side === 'BUY' ? 'up' : 'down');
  };

  return (
    <div className="bg-surface-container-low p-space-md rounded-lg flex flex-col space-y-space-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-space-xs">
          <Icon name="shopping_cart_checkout" className="text-primary text-[18px]" />
          <span className="font-headline-sm text-headline-sm text-on-surface">Execution Dock</span>
        </div>
        <span className="font-data-mono-sm text-data-mono-sm text-outline">{s.dock.slippage}</span>
      </div>
      <div className="grid grid-cols-2 gap-space-xs p-0.5 bg-surface-container-lowest rounded">
        <button type="button" onClick={() => setSide('BUY')} className={cx('py-1.5 font-label-md text-label-md font-bold rounded transition-all', side === 'BUY' ? 'bg-secondary text-on-secondary shadow' : 'text-on-surface-variant hover:text-on-surface')}>
          BUY / LONG
        </button>
        <button type="button" onClick={() => setSide('SELL')} className={cx('py-1.5 font-label-md text-label-md font-bold rounded transition-all', side === 'SELL' ? 'bg-tertiary-container text-white shadow' : 'text-on-surface-variant hover:text-on-surface')}>
          SELL / SHORT
        </button>
      </div>
      <div className="space-y-space-xs font-label-md text-label-md">
        <div className="flex items-center justify-between">
          <span className="text-outline font-label-sm text-label-sm">ORDER TYPE</span>
          <div className="flex gap-1">
            {['LIMIT', 'MKT', 'STOP-LIM'].map((t) => (
              <button key={t} type="button" onClick={() => setType(t)} className={cx('px-2 py-0.5 rounded font-data-mono-sm text-data-mono-sm cursor-pointer', t === type ? 'bg-surface-container-high text-primary font-semibold' : 'text-outline hover:text-on-surface')}>
                {t}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-space-xs">
          <label className="bg-surface-container-lowest p-space-xs rounded flex flex-col">
            <span className="text-outline font-data-mono-sm text-[12px]">{type === 'MKT' ? 'MARKET (EST)' : type === 'STOP-LIM' ? 'STOP PRICE' : 'LIMIT PRICE'}</span>
            <input
              disabled={type === 'MKT'}
              value={type === 'MKT' ? s.quote.price.toFixed(2) : price}
              onChange={(e) => setPrice(e.target.value)}
              className="bg-transparent font-data-mono-md text-data-mono-md text-on-surface font-bold focus:outline-none w-full disabled:text-outline"
              type="text"
            />
          </label>
          <label className="bg-surface-container-lowest p-space-xs rounded flex flex-col">
            <span className="text-outline font-data-mono-sm text-[12px]">SHARES</span>
            <input value={shares} onChange={(e) => setShares(e.target.value.replace(/\D/g, ''))} className="bg-transparent font-data-mono-md text-data-mono-md text-on-surface font-bold focus:outline-none w-full" type="text" />
          </label>
        </div>
        <div className="flex items-center justify-between font-data-mono-sm text-data-mono-sm text-outline">
          {[25, 50, 75].map((p) => (
            <button key={p} type="button" onClick={() => setPct(p)} className={cx('cursor-pointer hover:text-primary', alloc === p && 'text-primary font-bold')}>{p}%</button>
          ))}
          <button type="button" onClick={() => setPct(100)} className={cx('px-1.5 py-0.5 rounded cursor-pointer', alloc === 100 ? 'bg-surface-container-high text-on-surface font-bold' : 'hover:text-primary')}>100% MAX</button>
          <span className="text-on-surface-variant font-medium">≈ ${notional}</span>
        </div>
      </div>
      <button
        type="button"
        disabled={isLoading || qty === 0}
        onClick={submit}
        className={cx(
          'w-full py-2.5 rounded font-headline-sm text-headline-sm font-bold flex items-center justify-center gap-space-xs transition-colors shadow-md disabled:opacity-60',
          side === 'BUY' ? 'bg-secondary hover:bg-secondary-container text-on-secondary' : 'bg-tertiary-container hover:brightness-110 text-white',
        )}
      >
        <Icon name={isLoading ? 'progress_activity' : 'send'} className={cx('text-[18px]', isLoading && 'animate-spin')} />
        <span>SUBMIT {side} ORDER ({qty} {s.ticker})</span>
      </button>
      <Link to="/auto-trade" className="flex items-center justify-center gap-1 font-label-sm text-label-sm text-primary hover:text-primary-fixed pt-1 transition-colors">
        <Icon name="tune" className="text-[14px]" />
        <span>Create Trailing Stop Ratchet Rule for {s.ticker}</span>
      </Link>
    </div>
  );
}

function BookRow({ row, side }) {
  const ask = side === 'ask';
  return (
    <div className="relative flex items-center justify-between px-space-xs py-0.5 rounded overflow-hidden">
      <div className={cx('absolute top-0 bottom-0', ask ? 'right-0 bg-tertiary-container/15' : 'left-0 bg-secondary/15')} style={{ width: `${row.depth}%` }} />
      <span className={cx('font-semibold z-10', ask ? 'text-tertiary' : 'text-secondary')}>{row.price}</span>
      <span className={cx('z-10', ask ? 'text-on-surface-variant' : 'text-on-surface')}>{row.size}</span>
      <span className="text-outline z-10">{row.venue}</span>
    </div>
  );
}

function Level2({ book }) {
  return (
    <div className="bg-surface-container-low p-space-md rounded-lg flex flex-col space-y-space-xs">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-space-xs">
          <Icon name="view_agenda" className="text-primary text-[18px]" />
          <span className="font-headline-sm text-headline-sm text-on-surface">Level 2 Book</span>
        </div>
        <div className="flex items-center gap-1 font-data-mono-sm text-data-mono-sm">
          <span className="text-secondary font-bold">BID {book.bidPct}%</span>
          <span className="text-outline">/</span>
          <span className="text-tertiary font-bold">{100 - book.bidPct}% ASK</span>
        </div>
      </div>
      <div className="w-full h-1.5 rounded-full bg-surface-container-high overflow-hidden flex">
        <div className="h-full bg-secondary" style={{ width: `${book.bidPct}%` }} />
        <div className="h-full bg-tertiary-container" style={{ width: `${100 - book.bidPct}%` }} />
      </div>
      <div className="space-y-0.5 pt-1 font-data-mono-sm text-data-mono-sm">
        {book.asks.map((r) => <BookRow key={r.price} row={r} side="ask" />)}
        <div className="py-1 px-space-xs flex items-center justify-between bg-surface-container-high/80 rounded my-0.5">
          <span className="text-outline font-semibold">{book.spread}</span>
          <span className="text-secondary font-bold">{book.last}</span>
        </div>
        {book.bids.map((r) => <BookRow key={r.price} row={r} side="bid" />)}
      </div>
    </div>
  );
}

function FactorRadar({ f }) {
  return (
    <div className="bg-surface-container-low p-space-md rounded-lg flex flex-col justify-between space-y-space-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-space-xs">
          <Icon name="radar" className="text-primary text-[18px]" />
          <span className="font-headline-sm text-headline-sm text-on-surface">Barra Factor Radar</span>
        </div>
        <span className="font-data-mono-sm text-data-mono-sm text-secondary font-bold">{f.rank}</span>
      </div>
      <div className="space-y-space-xs pt-1">
        {f.items.map((it) => {
          const t = FACTOR[it.tone];
          return (
            <div key={it.label} className="space-y-0.5">
              <div className="flex justify-between font-label-sm text-label-sm">
                <span className={cx('font-medium', t.label)}>{it.label}</span>
                <span className={cx('font-data-mono-sm text-data-mono-sm font-bold', t.value)}>{it.pct}th %tile</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-surface-container-high overflow-hidden">
                <div className={cx('h-full', t.bar)} style={{ width: `${it.pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>
      <div className="bg-surface-container-lowest p-space-xs rounded flex items-center justify-between font-data-mono-sm text-data-mono-sm">
        <span className="text-outline">REGIME MATCH:</span>
        <span className="text-secondary font-bold">{f.regime}</span>
      </div>
    </div>
  );
}

function AlgorithmMatrix({ m }) {
  return (
    <div className="bg-surface-container-low p-space-md rounded-lg flex flex-col justify-between space-y-space-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-space-xs">
          <Icon name="verified" className="text-secondary text-[18px]" />
          <span className="font-headline-sm text-headline-sm text-on-surface">Algorithm Matrix</span>
        </div>
        <div className="flex items-center gap-1 font-data-mono-sm text-data-mono-sm">
          <span className="text-secondary font-bold">{m.bull} BULL</span>
          <span className="text-outline">/</span>
          <span className="text-tertiary font-bold">{m.caution} CAUTION</span>
        </div>
      </div>
      <div className="space-y-space-xs">
        {m.items.map((it) => (
          <div key={it.label} className="flex items-center justify-between bg-surface-container-lowest p-space-xs rounded">
            <div className="flex items-center gap-space-xs">
              <Icon name={it.ok ? 'check_circle' : 'warning'} className={cx('text-[16px]', it.ok ? 'text-secondary' : 'text-tertiary')} />
              <span className={cx('font-label-sm text-label-sm', it.ok ? 'text-on-surface font-medium' : 'text-on-surface-variant')}>{it.label}</span>
            </div>
            <span className={cx('font-data-mono-sm text-data-mono-sm font-bold', it.ok ? 'text-secondary' : 'text-tertiary')}>{it.pts}</span>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between font-data-mono-sm text-data-mono-sm text-outline">
        <span>{m.confidence}</span>
        <span className="text-secondary font-bold">{m.signal}</span>
      </div>
    </div>
  );
}

function DarkPool({ dp }) {
  return (
    <div className="bg-surface-container-low p-space-md rounded-lg flex flex-col justify-between space-y-space-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-space-xs">
          <Icon name="water_drop" className="text-primary text-[18px]" />
          <span className="font-headline-sm text-headline-sm text-on-surface">Dark Pool Tape</span>
        </div>
        <span className="font-data-mono-sm text-data-mono-sm text-primary font-bold">{dp.pcRatio}</span>
      </div>
      <div className="space-y-space-xs">
        {dp.prints.map((p) => (
          <div key={p.time} className="bg-surface-container-lowest p-space-xs rounded flex items-center justify-between">
            <div className="flex flex-col">
              <span className={cx('font-data-mono-sm text-data-mono-sm font-bold', p.options ? 'text-primary' : 'text-on-surface')}>{p.title}</span>
              <span className="font-label-sm text-label-sm text-outline">{p.sub}</span>
            </div>
            <div className="text-right">
              <span className={cx('font-data-mono-sm text-data-mono-sm font-bold', p.options ? 'text-primary' : 'text-secondary')}>{p.value}</span>
              <span className="block font-data-mono-sm text-[12px] text-outline">{p.time}</span>
            </div>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between font-data-mono-sm text-data-mono-sm text-outline">
        <span>TOTAL DP VOL TODAY:</span>
        <span className="text-on-surface font-bold">{dp.total}</span>
      </div>
    </div>
  );
}

function Financials({ f }) {
  return (
    <div className="bg-surface-container-low p-space-md rounded-lg flex flex-col space-y-space-sm">
      <div className="flex items-center justify-between border-b border-surface-container pb-space-xs">
        <div className="flex items-center gap-space-xs">
          <Icon name="account_balance" className="text-primary text-[18px]" />
          <span className="font-headline-sm text-headline-sm text-on-surface">Institutional Financials &amp; Valuation Catalyst</span>
        </div>
        <div className="flex items-center gap-space-md font-data-mono-sm text-data-mono-sm">
          <span>NEXT CATALYST: <strong className="text-secondary">{f.catalyst}</strong></span>
          <span>CONSENSUS EPS: <strong className="text-on-surface">{f.eps}</strong></span>
          <span>HIST BEAT: <strong className="text-secondary">{f.beat}</strong></span>
        </div>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-space-gutter pt-space-xs">
        {f.cards.map((c) => (
          <div key={c.label} className="bg-surface-container-lowest p-space-xs rounded flex flex-col">
            <span className="font-label-sm text-label-sm text-outline">{c.label}</span>
            <span className={cx('font-data-mono-md text-data-mono-md font-bold mt-1', TEXT[c.valueTone ?? 'default'])}>{c.value}</span>
            <span className={cx('font-data-mono-sm text-data-mono-sm mt-0.5', TEXT[c.subTone])}>{c.sub}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Execution-centric stock workspace (design: stock_detail_aapl). */
export default function ExecutionLayout({ s }) {
  return (
    <div className="flex flex-col w-full space-y-space-md">
      <Header s={s} />
      <KpiStrip kpis={s.kpis} />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-gutter">
        <PriceChart chart={s.chart} volume={s.volume} macd={s.macd} />
        <div className="lg:col-span-4 flex flex-col space-y-space-gutter">
          <ExecutionDock s={s} />
          <Level2 book={s.book} />
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-space-gutter">
        <FactorRadar f={s.factors} />
        <AlgorithmMatrix m={s.matrix} />
        <DarkPool dp={s.darkPool} />
      </div>
      <Financials f={s.financials} />
      {/* ownership (insiders, 13F funds, 5% holders) sits with the institutional financials */}
      <SmartMoneyPanel ticker={s.ticker} />
    </div>
  );
}
