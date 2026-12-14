import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import Icon from '../../components/common/Icon';
import Rich from '../../components/common/Rich';
import QueryState from '../../components/common/QueryState';
import { useGetPortfolioQuery, useGetPortfolioScenarioQuery, useSubmitOrderMutation } from '../../services/api';
import { routeOrder } from '../../services/routeOrder';
import { openKillSwitchDialog, pushToast, selectUi } from '../../features/ui/uiSlice';
import { downloadCsv } from '../../utils/csv';
import { cx } from '../../utils/cx';

const AVATAR = {
  primary10: 'bg-primary/10 text-primary',
  high: 'bg-surface-container-highest text-on-surface',
  tertiary: 'bg-tertiary-container/20 text-tertiary',
  secondary: 'bg-secondary-container/20 text-secondary',
  secondaryFixed: 'bg-secondary-fixed-dim/20 text-secondary-fixed',
  primaryContainer: 'bg-primary-container/20 text-primary',
  primary20: 'bg-primary/20 text-primary-fixed',
};
const STOP_MAIN = { trail: 'text-secondary font-semibold', target: 'text-primary font-semibold', stop: 'text-outline font-semibold', tertiary: 'text-tertiary font-semibold', outline: 'text-outline' };
const STOP_SUB = { outline: 'text-outline', strongUp: 'text-secondary-container' };
const TAG = { up: 'bg-secondary/15 text-secondary', down: 'bg-tertiary-container/20 text-tertiary', plain: 'bg-surface-container-highest text-outline', primary: 'bg-primary/20 text-primary', danger: 'bg-error-container/30 text-error' };
const VAL = { up: 'text-secondary', down: 'text-tertiary', muted: 'text-on-surface-variant', default: 'text-on-surface', primary: 'text-primary' };
const BANNER = {
  primary: { box: 'bg-primary-container/10 border-l-2 border-primary', dot: 'bg-primary', title: 'text-primary', status: 'bg-secondary-container/20 text-secondary' },
  danger: { box: 'bg-error-container/15 border-l-2 border-tertiary-container', dot: 'bg-tertiary-container', title: 'text-tertiary', status: 'bg-tertiary-container/80 text-white' },
  up: { box: 'bg-secondary-container/10 border-l-2 border-secondary', dot: 'bg-secondary', title: 'text-secondary', status: 'bg-secondary-container/20 text-secondary' },
};

function Header({ d }) {
  const dispatch = useDispatch();
  const [account, setAccount] = useState('paper');
  return (
    <div className="flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-space-sm bg-surface-container-low p-space-sm rounded-lg shadow-sm">
      <div className="flex items-center flex-wrap gap-space-sm">
        <div className="inline-flex p-0.5 bg-surface-container-lowest rounded">
          {d.accounts.map((a) => {
            const active = a.key === account;
            return (
              <button key={a.key} type="button" onClick={() => setAccount(a.key)} className={cx('px-space-md py-1 rounded font-label-md text-label-md flex items-center gap-space-xs transition-colors', active ? 'font-semibold bg-surface-container-high text-primary shadow-sm' : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high/50')}>
                {a.icon ? <Icon name={a.icon} className="text-[14px]" /> : <span className={cx('w-1.5 h-1.5 rounded-full', a.dot === 'up' ? 'bg-secondary' : 'bg-outline')} />}
                <span>{a.label}</span>
                {a.tag && <span className={cx('font-data-mono-sm text-data-mono-sm px-1 rounded', a.dot === 'up' ? 'bg-primary/10 text-primary' : 'bg-surface-container text-outline')}>{a.tag}</span>}
              </button>
            );
          })}
        </div>
        <div className="h-4 w-px bg-surface-container-highest hidden sm:block" />
        <div className="flex items-center gap-space-xs text-on-surface-variant">
          <span className="font-data-mono-sm text-data-mono-sm uppercase text-outline">OMS Status:</span>
          <span className="inline-flex items-center gap-1 font-data-mono-sm text-data-mono-sm font-semibold text-secondary">
            <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-pulse" /> {d.oms.status}
          </span>
          <span className="text-outline text-data-mono-sm">·</span>
          <span className="font-data-mono-sm text-data-mono-sm text-on-surface-variant">{d.oms.synced}</span>
        </div>
      </div>
      <div className="flex items-center gap-space-xs flex-wrap justify-end">
        <button type="button" onClick={() => dispatch(pushToast('ACH transfer sheet opened (paper ledger)'))} className="px-space-md py-1 bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-md rounded flex items-center gap-1 transition-colors">
          <Icon name="add_card" className="text-[16px] text-primary" /><span>Transfer</span>
        </button>
        <button type="button" onClick={() => dispatch(pushToast('Rebalance proposal: trim Tech -2.1%, add Cash +2.1%', 'up'))} className="px-space-md py-1 bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-md rounded flex items-center gap-1 transition-colors">
          <Icon name="tune" className="text-[16px] text-secondary" /><span>Rebalance</span>
        </button>
        <button type="button" onClick={() => downloadCsv('form-8949.csv', ['Ticker', 'Shares', 'Basis', 'Mark', 'Unrealized'], d.positions.map((p) => [p.ticker, p.shares, p.avg, p.mark, p.unrealized[0]]))} className="px-space-md py-1 bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-md rounded flex items-center gap-1 transition-colors">
          <Icon name="download" className="text-[16px] text-outline" /><span>Tax 8949 CSV</span>
        </button>
        <button type="button" onClick={() => dispatch(openKillSwitchDialog())} className="px-space-md py-1 bg-error-container/80 hover:bg-error-container text-on-error font-label-md text-label-md font-bold rounded flex items-center gap-1 transition-colors">
          <Icon name="dangerous" className="text-[16px]" /><span>Liquidate All</span>
        </button>
      </div>
    </div>
  );
}

function Kpis({ k }) {
  const card = 'bg-surface-container-low p-space-sm rounded-lg flex flex-col justify-between shadow-sm';
  const head = (label, tag, tone) => (
    <div className="flex items-center justify-between text-outline">
      <span className="font-label-sm text-label-sm uppercase tracking-wider">{label}</span>
      <span className={cx('font-data-mono-sm text-data-mono-sm', tone)}>{tag}</span>
    </div>
  );
  const foot = 'text-outline font-data-mono-sm text-data-mono-sm flex justify-between';
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-space-xs">
      <div className={card}>
        {head('Net Liquidation', 'USD', 'text-primary')}
        <div className="my-1">
          <div className="font-data-mono-lg text-data-mono-lg font-bold text-on-surface tracking-tight">{k.netLiq.value}</div>
          <div className="flex items-center gap-1 font-data-mono-sm text-data-mono-sm text-secondary">
            <Icon name="trending_up" className="text-[14px]" /><span>{k.netLiq.ytd}</span><span className="text-on-surface-variant font-normal">{k.netLiq.ytdAbs}</span>
          </div>
        </div>
        <div className="w-full bg-surface-container-high h-1 rounded-full overflow-hidden"><div className="bg-secondary h-full" style={{ width: `${k.netLiq.progress}%` }} /></div>
      </div>
      <div className={card}>
        {head('1D Unrealized P&L', 'DELTA', 'text-secondary')}
        <div className="my-1">
          <div className="font-data-mono-lg text-data-mono-lg font-bold text-secondary tracking-tight">{k.dayPnl.value}</div>
          <div className="flex items-center gap-1 font-data-mono-sm text-data-mono-sm text-secondary"><span className="font-semibold">{k.dayPnl.pct}</span><span className="text-on-surface-variant font-normal">vs prev close</span></div>
        </div>
        <div className={foot}><span>{k.dayPnl.high}</span><span>{k.dayPnl.low}</span></div>
      </div>
      <div className={card}>
        {head('Unrealized P&L', 'ALL POS', 'text-outline')}
        <div className="my-1">
          <div className="font-data-mono-lg text-data-mono-lg font-bold text-secondary tracking-tight">{k.unrealized.value}</div>
          <div className="flex items-center gap-1 font-data-mono-sm text-data-mono-sm text-secondary"><span>{k.unrealized.pct}</span><span className="text-on-surface-variant font-normal">on basis</span></div>
        </div>
        <div className={foot}><span>{k.unrealized.basis}</span><span>{k.unrealized.open}</span></div>
      </div>
      <div className={card}>
        {head('Realized P&L (YTD)', 'CLOSED', 'text-primary')}
        <div className="my-1">
          <div className="font-data-mono-lg text-data-mono-lg font-bold text-on-surface tracking-tight">{k.realized.value}</div>
          <div className="flex items-center gap-1 font-data-mono-sm text-data-mono-sm text-secondary"><span>{k.realized.execs}</span><span className="text-on-surface-variant font-normal">{k.realized.win}</span></div>
        </div>
        <div className={foot}><span>{k.realized.st}</span><span>{k.realized.lt}</span></div>
      </div>
      <div className={card}>
        {head('Cash & Liquidity', 'REG-T', 'text-primary')}
        <div className="my-1">
          <div className="font-data-mono-lg text-data-mono-lg font-bold text-on-surface tracking-tight">{k.cash.value}</div>
          <div className="flex items-center gap-1 font-data-mono-sm text-data-mono-sm text-primary"><span>{k.cash.bp}</span><span className="text-outline font-normal">{k.cash.lev}</span></div>
        </div>
        <div className={foot}><span>Margin Used:</span><span className="text-secondary">{k.cash.margin}</span></div>
      </div>
      <div className={card}>
        {head('Risk / Factors', k.risk.alpha, 'text-secondary')}
        <div className="my-1">
          <div className="flex items-baseline justify-between">
            <span className="font-data-mono-md text-data-mono-md font-bold text-on-surface">{k.risk.beta}</span>
            <span className="font-data-mono-md text-data-mono-md font-bold text-primary">{k.risk.sharpe}</span>
          </div>
          <div className="flex items-center justify-between font-data-mono-sm text-data-mono-sm text-on-surface-variant"><span>{k.risk.sortino}</span><span>{k.risk.calmar}</span></div>
        </div>
        <div className={foot}><span>{k.risk.var}</span><span className="text-secondary">Low Tail</span></div>
      </div>
    </div>
  );
}

function Panels({ d }) {
  const a = d.allocation;
  const al = d.alpha;
  const g = d.guardrails;
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-xs">
      <div className="lg:col-span-4 bg-surface-container-low p-space-sm rounded-lg flex flex-col justify-between shadow-sm">
        <div className="flex items-center justify-between mb-space-xs">
          <div className="flex items-center gap-space-xs"><Icon name="donut_large" className="text-[16px] text-primary" /><span className="font-headline-sm text-headline-sm text-on-surface">Sector Allocation</span></div>
          <span className="font-data-mono-sm text-data-mono-sm text-outline">{a.drift}</span>
        </div>
        <div className="space-y-space-xs">
          <div className="w-full h-3 rounded-full overflow-hidden flex bg-surface-container-highest">
            {a.slices.map((s) => <div key={s.label} className={cx(s.color, 'hover:opacity-90 transition-opacity')} style={{ width: `${s.pct}%` }} title={`${s.title}: ${s.pct}%`} />)}
          </div>
          <div className="grid grid-cols-2 gap-x-space-sm gap-y-1 pt-1 font-data-mono-sm text-data-mono-sm">
            {a.slices.map((s) => (
              <div key={s.label} className="flex items-center justify-between">
                <span className="flex items-center gap-1.5"><span className={cx('w-2 h-2 rounded-full', s.color)} />{s.label}</span>
                <span className="font-semibold text-on-surface">{s.pct.toFixed(1)}% <span className="text-outline font-normal">({s.value})</span></span>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-2 pt-1.5 bg-surface-container rounded p-space-xs flex items-center justify-between font-label-sm text-label-sm text-on-surface-variant">
          <span>Portfolio Concentration Index (HHI): <strong className="font-data-mono-sm text-on-surface font-semibold">{a.hhi}</strong></span>
          <span className="text-secondary font-medium">{a.rebalanced}</span>
        </div>
      </div>
      <div className="lg:col-span-5 bg-surface-container-low p-space-sm rounded-lg flex flex-col justify-between shadow-sm">
        <div className="flex items-center justify-between mb-space-xs">
          <div className="flex items-center gap-space-sm">
            <span className="font-headline-sm text-headline-sm text-on-surface">Cumulative Alpha Performance</span>
            <span className="font-data-mono-sm text-data-mono-sm px-1.5 bg-secondary/10 text-secondary rounded font-bold">{al.spread}</span>
          </div>
          <div className="flex items-center gap-2 font-data-mono-sm text-data-mono-sm">
            <span className="flex items-center gap-1"><span className="w-2 h-0.5 bg-primary" />{al.port}</span>
            <span className="flex items-center gap-1"><span className="w-2 h-0.5 bg-outline" />{al.spy}</span>
          </div>
        </div>
        <div className="relative w-full h-24 my-1">
          <svg className="w-full h-full overflow-visible" preserveAspectRatio="none" viewBox="0 0 500 100">
            <defs>
              <linearGradient id="portGrad" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#aec6ff" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#aec6ff" stopOpacity="0.0" />
              </linearGradient>
            </defs>
            {[20, 50, 80].map((y) => <line key={y} stroke="#212b38" strokeDasharray="3,3" strokeWidth="1" x1="0" x2="500" y1={y} y2={y} />)}
            <path d={al.spyPath} fill="none" stroke="#8c909f" strokeDasharray="4,2" strokeWidth="1.5" />
            <path d={`${al.portPath} L500,100 L0,100 Z`} fill="url(#portGrad)" />
            <path d={al.portPath} fill="none" stroke="#aec6ff" strokeWidth="2.5" />
            <circle cx="500" cy="16" fill="#45fda3" r="3.5" />
          </svg>
        </div>
        <div className="flex items-center justify-between font-data-mono-sm text-data-mono-sm text-outline pt-1">
          {al.xLabels.map((x) => <span key={x}>{x}</span>)}
        </div>
      </div>
      <div className="lg:col-span-3 bg-surface-container-low p-space-sm rounded-lg flex flex-col justify-between shadow-sm">
        <div className="flex items-center justify-between mb-space-xs">
          <div className="flex items-center gap-space-xs"><Icon name="shield" className="text-[16px] text-error" /><span className="font-headline-sm text-headline-sm text-on-surface">Execution Guardrails</span></div>
          <span className="font-data-mono-sm text-data-mono-sm px-1 bg-secondary/15 text-secondary rounded">{g.status}</span>
        </div>
        <div className="space-y-space-xs">
          {g.items.map((it) => (
            <div key={it.label}>
              <div className="flex items-center justify-between font-label-sm text-label-sm">
                <span className="text-on-surface-variant">{it.label}</span>
                <span className={cx('font-data-mono-sm text-data-mono-sm', { up: 'text-secondary', strongDownSemibold: 'text-tertiary-container font-semibold', defaultSemibold: 'text-on-surface font-semibold' }[it.tone])}>{it.value}</span>
              </div>
              <div className="w-full bg-surface-container-high h-1.5 rounded-full overflow-hidden mt-1"><div className={cx(it.bar, 'h-full')} style={{ width: `${it.pct}%` }} /></div>
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between font-data-mono-sm text-data-mono-sm text-outline pt-1">
          <span>{g.stress}</span>
          <Link to="/strategy-lab" className="text-primary hover:underline">Stress Lab →</Link>
        </div>
      </div>
    </div>
  );
}

function Banner({ b, onAction }) {
  const t = BANNER[b.tone];
  return (
    <div className={cx('rounded-lg p-space-sm flex flex-col md:flex-row md:items-center justify-between gap-space-sm', t.box)}>
      <div className="flex flex-col gap-1">
        <span className={cx('font-data-mono-sm text-data-mono-sm font-bold uppercase tracking-wider flex items-center gap-1.5 px-1.5 py-0.5 rounded bg-surface-container-lowest/60 self-start', t.title)}>
          <span className={cx('w-1.5 h-1.5 rounded-full animate-pulse', t.dot)} /> {b.title}
        </span>
        <div className="flex flex-wrap items-center gap-x-space-sm gap-y-1 font-data-mono-sm text-data-mono-sm text-on-surface-variant">
          <span className={cx('px-1.5 py-0.5 rounded font-bold uppercase', t.status)}>{b.status}</span>
          {b.facts.map((f, i) => <span key={i}>· <Rich value={f} /></span>)}
        </div>
      </div>
      <div className={cx('flex gap-space-xs shrink-0', b.actions.some((a) => a.link) ? 'flex-col items-start' : 'items-center')}>
        {b.actions.map((a) =>
          a.link ? (
            <button key={a.label} type="button" onClick={() => onAction(a.do)} className={cx('flex items-center gap-1 font-label-sm text-label-sm hover:underline', a.do === 'reset' ? 'text-outline' : 'text-primary')}>
              <Icon name={a.icon} className="text-[14px]" /> {a.label}
            </button>
          ) : (
            <button key={a.label} type="button" onClick={() => onAction(a.do)} className={cx('px-space-sm py-1 rounded font-label-sm text-label-sm font-semibold flex items-center gap-1 transition-colors', a.danger ? 'bg-tertiary-container/30 text-tertiary hover:bg-tertiary-container hover:text-white' : 'bg-surface-container hover:bg-surface-container-high text-on-surface')}>
              {a.icon && <Icon name={a.icon} className="text-[15px]" />} {a.label}
            </button>
          ),
        )}
      </div>
    </div>
  );
}

function RuleChip({ label, icon = 'smart_toy', discretionary, closed, onClick }) {
  if (discretionary) {
    return (
      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-surface-container-highest text-on-surface-variant font-label-sm text-[13px]">
        <Icon name="person" className="text-[12px]" /> Discretionary
      </span>
    );
  }
  return (
    <button type="button" onClick={onClick} className={cx('inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-label-sm text-[13px] font-medium', closed ? 'bg-surface-container-high text-outline line-through decoration-transparent' : 'bg-primary-container/20 text-primary hover:bg-primary-container/30')}>
      <Icon name={icon} className="text-[12px]" /> {label}
    </button>
  );
}

function PositionRow({ p, i, onTrade, onRule }) {
  const stop = p.stop;
  return (
    <tr className={cx('hover:bg-surface-container transition-colors group h-9', i % 2 === 0 ? 'bg-surface-container-low' : 'bg-surface-container-lowest/40', p.closed && 'opacity-70')}>
      <td className="py-1 px-space-sm">
        <div className="flex items-center gap-space-xs">
          <span className={cx('w-6 h-6 rounded font-bold flex items-center justify-center font-headline-sm text-[13px]', AVATAR[p.avatar])}>{p.ticker[0]}</span>
          <Link to={`/stock/${p.ticker}`}>
            <div className="font-bold text-on-surface tracking-tight flex items-center gap-1">
              <span className="hover:text-primary">{p.ticker}</span>
              <span className="font-label-sm text-[12px] text-outline px-1 rounded bg-surface-container-highest">{p.exchange}</span>
              {p.tag && <span className={cx('font-label-sm text-[12px] px-1 rounded font-bold', TAG[p.tagTone])}>{p.tag}</span>}
            </div>
            <div className="text-[12px] text-on-surface-variant font-label-sm">{p.name}</div>
          </Link>
        </div>
      </td>
      <td className="py-1 px-space-sm text-right font-medium text-on-surface">{p.shares}</td>
      <td className="py-1 px-space-sm text-right text-on-surface-variant">{p.avg}</td>
      <td className="py-1 px-space-sm text-right font-bold text-on-surface">{p.mark}</td>
      <td className="py-1 px-space-sm text-right font-bold text-on-surface">{p.value}</td>
      <td className={cx('py-1 px-space-sm text-right', VAL[p.d1[2] ?? 'up'])}>
        <span className="font-bold">{p.d1[0]}</span> <span className="text-[12px] block opacity-80">{p.d1[1]}</span>
      </td>
      <td className={cx('py-1 px-space-sm text-right', VAL[p.unrealized[2] ?? 'up'])}>
        <span className="font-bold">{p.unrealized[0]}</span> <span className="text-[12px] block opacity-80">{p.unrealized[1]}</span>
      </td>
      <td className="py-1 px-space-sm text-right">
        <span className={STOP_MAIN[stop[1]]}>{stop[0]}</span> <span className={cx('text-[12px] block', STOP_SUB[stop[3]] ?? 'text-outline')}>{stop[2]}</span>
      </td>
      <td className="py-1 px-space-sm">
        {p.ruleLabel ? (
          <RuleChip label={p.ruleLabel} icon={p.ruleIcon} closed={p.closed} onClick={onRule} />
        ) : p.rule ? (
          <RuleChip label={`Rule #${p.rule}`} onClick={onRule} />
        ) : (
          <RuleChip discretionary />
        )}
      </td>
      <td className="py-1 px-space-sm text-center">
        {p.closed ? (
          <span className="text-outline text-[13px] font-label-md">Flat</span>
        ) : (
          <div className="inline-flex items-center gap-1 opacity-90 group-hover:opacity-100">
            <button type="button" onClick={() => onTrade('trim', p)} className="px-1.5 py-0.5 bg-surface-container-high hover:bg-primary hover:text-on-primary rounded text-[13px] font-label-md transition-colors" title="Trim 50% Position">Trim 50%</button>
            {p.pairLeg ? (
              <button type="button" onClick={() => onTrade('unwind', p)} className="px-1.5 py-0.5 bg-tertiary-container/20 hover:bg-tertiary-container text-tertiary hover:text-on-tertiary rounded text-[13px] font-label-md transition-colors">Unwind Pair</button>
            ) : (
              <>
                <button type="button" onClick={() => onTrade('close', p)} className="px-1.5 py-0.5 bg-tertiary-container/20 hover:bg-tertiary-container text-tertiary hover:text-on-tertiary rounded text-[13px] font-label-md transition-colors" title="Market Close Position">Close</button>
                <button type="button" onClick={() => onTrade('hedge', p)} className="p-1 hover:bg-surface-container-high rounded text-outline hover:text-on-surface" title="Hedge with Options">
                  <Icon name="shield" className="text-[14px]" />
                </button>
              </>
            )}
          </div>
        )}
      </td>
    </tr>
  );
}

function PairGroupRow({ r, onAction }) {
  if (r.kind === 'archived') {
    return (
      <tr className="bg-surface-container-lowest/60 font-data-mono-sm text-data-mono-sm text-outline h-8">
        <td className="py-1 px-space-sm" colSpan={2}>
          <span className="flex items-center gap-1 text-[13px]"><Icon name="check_circle" className="text-[14px] text-secondary" /> {r.text}</span>
        </td>
        <td className="py-1 px-space-sm"><span className="px-1 rounded bg-surface-container text-[12px]">{r.settled}</span></td>
        {r.cells.map((c, i) => <td key={i} className={cx('py-1 px-space-sm text-right', c[2] === 'up' && 'text-secondary')}>{c[0]}</td>)}
        <td className="py-1 px-space-sm" />
        <td className="py-1 px-space-sm text-center"><button type="button" onClick={() => onAction(r.action.do)} className="text-[13px] hover:text-on-surface">{r.action.label}</button></td>
      </tr>
    );
  }
  return (
    <tr className={cx('font-data-mono-sm text-data-mono-sm h-11', r.settled ? 'bg-surface-container-high/40' : 'bg-primary-container/10 border-l-2 border-primary')}>
      <td className="py-1 px-space-sm" colSpan={2}>
        <div className="flex items-center gap-space-xs">
          {r.armed ? <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-pulse" /> : <Icon name={r.icon} className={cx('text-[16px]', r.settled ? 'text-tertiary' : 'text-primary')} />}
          <span className={cx('font-bold text-[13px] leading-tight', r.settled ? 'text-outline line-through' : 'text-primary')}>{r.title}</span>
          <span className={cx('px-1 rounded text-[12px] font-bold leading-tight', TAG[r.chipTone])}>{r.chip}</span>
        </div>
      </td>
      {r.cells.map((c, i) =>
        c[2] === 'rule' ? (
          <td key={i} className="py-1 px-space-sm"><RuleChip label={c[0]} onClick={() => onAction('rule')} /></td>
        ) : (
          <td key={i} className={cx('py-1 px-space-sm text-right', VAL[c[2]] ?? 'text-on-surface')}>
            <span className="font-bold">{c[0]}</span> {c[1] && <span className="text-[12px] block opacity-80">{c[1]}</span>}
          </td>
        ),
      )}
      <td className="py-1 px-space-sm text-center" colSpan={3}>
        <button type="button" onClick={() => onAction(r.action.do)} className={cx('px-space-sm py-1 rounded text-[13px] font-label-md font-semibold transition-colors', r.settled ? 'bg-surface-container-high text-on-surface hover:bg-surface-bright' : 'bg-primary/20 text-primary hover:bg-primary hover:text-on-primary')}>
          {r.action.label}
        </button>
      </td>
    </tr>
  );
}

function RestingPanel({ r, onCancel }) {
  return (
    <div className="bg-surface-container-low p-space-sm rounded-lg flex flex-col justify-between shadow-sm">
      <div>
        <div className="flex items-center justify-between mb-space-xs">
          <div className="flex items-center gap-space-xs">
            <Icon name="schedule_send" className="text-[16px] text-primary" />
            <span className="font-headline-sm text-headline-sm text-on-surface">{r.title}</span>
          </div>
          <span className={cx('font-data-mono-sm text-data-mono-sm px-1.5 rounded font-bold', TAG[r.badge[1]])}>{r.badge[0]}</span>
        </div>
        <div className="space-y-space-xs pt-1">
          {r.items.map((it, i) => (
            <div key={i} className={cx('p-space-xs rounded bg-surface-container flex items-center justify-between', it.accent && `border-l-2 ${it.accent === 'tertiary' ? 'border-tertiary-container' : it.accent === 'up' ? 'border-secondary' : 'border-primary'}`, it.struck && 'opacity-60')}>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 font-data-mono-sm text-data-mono-sm flex-wrap">
                  <span className={cx('font-bold', it.tickerTone === 'tertiary' ? 'text-tertiary' : 'text-on-surface', it.struck && 'line-through')}>{it.ticker}</span>
                  <span className={cx('px-1 rounded text-[12px] font-semibold', TAG[it.typeTone] ?? TAG.up)}>{it.type}</span>
                  <span className={cx(it.detailTone === 'tertiary' ? 'text-tertiary' : 'text-on-surface-variant', it.struck && 'line-through')}>{it.detail}</span>
                </div>
                <div className="text-[12px] text-outline font-label-sm">{it.note}</div>
              </div>
              <button type="button" onClick={() => onCancel(it)} className="p-1 hover:bg-surface-container-high rounded text-outline hover:text-error shrink-0" title="Cancel Order">
                <Icon name={it.icon ?? 'cancel'} className="text-[14px]" />
              </button>
            </div>
          ))}
          {r.notice && (
            <div className={cx('p-space-xs rounded flex items-start gap-1 font-data-mono-sm text-data-mono-sm', r.noticeTone === 'up' ? 'text-on-surface-variant' : 'text-outline')}>
              <Icon name={r.noticeTone === 'up' ? 'verified' : 'error'} className={cx('text-[14px] shrink-0', r.noticeTone === 'up' ? 'text-secondary' : 'text-tertiary')} />
              <span>{r.notice}</span>
            </div>
          )}
        </div>
      </div>
      <div className="mt-space-sm pt-space-xs flex items-center justify-between font-data-mono-sm text-data-mono-sm text-outline">
        <span><Rich value={r.footer} /></span>
        <button type="button" onClick={() => onCancel(null)} className="text-primary hover:underline">{r.footerAction}</button>
      </div>
    </div>
  );
}

function LedgerPanel({ l, onLink }) {
  return (
    <div className="bg-surface-container-low p-space-sm rounded-lg flex flex-col justify-between shadow-sm">
      <div>
        <div className="flex items-center justify-between mb-space-xs gap-space-xs">
          <div className="flex items-center gap-space-xs">
            <Icon name={l.icon} className={cx('text-[16px]', l.icon === 'receipt_long' && l.badge[1] === 'plain' ? 'text-on-surface-variant' : 'text-secondary')} />
            <span className="font-headline-sm text-headline-sm text-on-surface">{l.title}</span>
          </div>
          <span className={cx('font-data-mono-sm text-data-mono-sm shrink-0', l.badge[1] === 'plain' ? 'text-outline' : 'px-1.5 rounded font-bold bg-secondary/15 text-secondary')}>{l.badge[0]}</span>
        </div>
        <div className="space-y-space-xs pt-1">
          {l.items.map((it) => (
            <div key={it.head} className="p-space-xs rounded bg-surface-container font-data-mono-sm text-data-mono-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className={cx('font-bold', it.headTone === 'tertiary' ? 'text-tertiary' : 'text-on-surface')}>{it.head}</span>
                  <span className="text-outline">@</span>
                  <span className="text-on-surface font-semibold">{it.at}</span>
                  {it.tag && <span className="px-1 rounded text-[12px] font-bold bg-tertiary-container/20 text-tertiary">{it.tag}</span>}
                </div>
                <span className={cx('font-bold', it.statusTone === 'outline' ? 'text-outline text-[12px]' : 'text-secondary')}>{it.status}</span>
              </div>
              <div className="flex items-center justify-between text-[12px] text-outline mt-0.5 gap-space-xs">
                <span>{it.time}</span>
                <span className="shrink-0">{it.id}</span>
              </div>
            </div>
          ))}
          {l.summary && (
            <div className="p-space-xs rounded bg-surface-container-lowest font-data-mono-sm text-[12px] text-outline">
              <div className="flex items-center justify-between font-bold text-secondary text-data-mono-sm">
                <span>{l.summary[0][0]}</span>
                <span>{l.summary[0][1]}</span>
              </div>
              <div className="mt-0.5">{l.summary[1]}</div>
            </div>
          )}
        </div>
      </div>
      <div className="mt-space-sm pt-space-xs flex items-center justify-between flex-wrap gap-1 font-data-mono-sm text-data-mono-sm text-outline">
        {l.footer && <span><Rich value={l.footer} /></span>}
        {l.footerAction && <button type="button" onClick={() => onLink('audit')} className="text-primary hover:underline">{l.footerAction}</button>}
        {l.links?.map((k) => (
          <button key={k.label} type="button" onClick={() => onLink(k.do)} className={cx('flex items-center gap-1 hover:underline', k.danger ? 'text-tertiary' : k.tone === 'up' ? 'text-secondary' : k.tone === 'muted' ? 'text-outline' : 'text-primary')}>
            <Icon name={k.icon} className="text-[14px]" /> {k.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function PortfolioView({ d, s, variant }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { tradingMode } = useSelector(selectUi);
  const [submitOrder] = useSubmitOrderMutation();
  const [tab, setTab] = useState('open');
  const [filter, setFilter] = useState('');
  const [closed, setClosed] = useState([]);

  const kpis = s?.kpiOverrides ? { ...d.kpis, realized: { ...d.kpis.realized, ...s.kpiOverrides.realized } } : d.kpis;
  const resting = s?.resting ?? d.resting;
  const ledger = s?.ledger ?? d.ledger;

  const positions = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return d.positions
      .filter((p) => !closed.includes(p.ticker))
      .filter((p) => !s?.visibleTickers || s.visibleTickers.includes(p.ticker))
      .filter((p) => !q || p.ticker.toLowerCase().includes(q) || (p.rule ?? 'discretionary').toLowerCase().includes(q));
  }, [d.positions, s, filter, closed]);

  const legs = (s?.pairRows ?? []).filter((r) => r.kind === 'leg').map((r) => ({ ...r, ruleLabel: r.rule, rule: undefined, pairLeg: !r.closed }));
  const groups = (s?.pairRows ?? []).filter((r) => r.kind !== 'leg');

  const onAction = (what) => {
    if (what === 'reset') navigate('/portfolio');
    if (what === 'unwind') {
      dispatch(pushToast('Emergency unwind routed: 2/2 legs liquidated at mid-cross (3.2ms)', 'down'));
      navigate('/portfolio/settled');
    }
    if (what === 'postmortem') navigate('/strategy-lab/post-mortem/AT-051');
    if (what === 'rule') navigate('/auto-trade/AT-052');
    if (what === 'inspect') navigate('/auto-trade/AT-051');
    if (what === 'audit') navigate('/auto-trade/AT-051/settled');
    if (what === 'export') downloadCsv('pair-ledger.csv', ['Order', 'Price', 'Status', 'Time', 'ID'], ledger.items.map((i) => [i.head, i.at, i.status, i.time, i.id]));
  };

  const onTrade = async (kind, p) => {
    if (kind === 'unwind') return onAction('unwind');
    if (kind === 'hedge') return dispatch(pushToast(`Protective put ladder staged for ${p.ticker} (30 DTE, 5% OTM)`));
    const qty = kind === 'trim' ? Math.floor(Number(p.shares) / 2) : Number(p.shares);
    const ok = await routeOrder(submitOrder, { ticker: p.ticker, side: 'SELL', qty, type: 'MKT', mode: tradingMode }, dispatch, `${tradingMode === 'paper' ? 'Paper' : 'LIVE'} SELL ${qty} ${p.ticker} @ MKT routed`, 'down');
    if (ok && kind === 'close') setClosed((c) => [...c, p.ticker]);
  };

  const visibleCount = positions.length + legs.length;
  return (
    <div className="flex flex-col w-full space-y-space-md text-on-surface">
      <Header d={d} />
      <Kpis k={kpis} />
      <Panels d={d} />
      {s?.banner && <Banner b={s.banner} onAction={onAction} />}
      <div className="bg-surface-container-low rounded-lg shadow-sm overflow-hidden flex flex-col">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-space-sm p-space-sm bg-surface-container-low">
          <div className="flex items-center gap-1 overflow-x-auto">
            {d.tabs.map((t) => (
              <button key={t.key} type="button" onClick={() => setTab(t.key)} className={cx('px-space-md py-1.5 rounded font-label-md text-label-md flex items-center gap-space-xs transition-colors', tab === t.key ? 'font-semibold bg-surface-container-high text-primary' : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high/50')}>
                <span>{t.label}</span>
                {t.count != null && <span className={cx('font-data-mono-sm text-data-mono-sm px-1.5 rounded-full', tab === t.key ? 'bg-primary/20 text-primary' : 'bg-surface-container text-outline')}>{t.count}</span>}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-space-xs">
            <div className="flex items-center bg-surface-container rounded px-space-sm py-1">
              <Icon name="search" className="text-[16px] text-outline mr-1" />
              <input value={filter} onChange={(e) => setFilter(e.target.value)} className="bg-transparent text-on-surface font-data-mono-sm text-data-mono-sm focus:outline-none w-36 placeholder:text-outline" placeholder="Filter ticker or rule..." type="text" />
            </div>
            <button type="button" className="px-space-sm py-1 bg-surface-container hover:bg-surface-container-high rounded text-on-surface-variant hover:text-on-surface font-label-sm text-label-sm flex items-center gap-1">
              <Icon name="filter_list" className="text-[16px]" /><span>Filter</span>
            </button>
            <button type="button" className="px-space-sm py-1 bg-surface-container hover:bg-surface-container-high rounded text-on-surface-variant hover:text-on-surface font-label-sm text-label-sm flex items-center gap-1">
              <Icon name="view_column" className="text-[16px]" /><span>Columns</span>
            </button>
          </div>
        </div>
        <div className="overflow-x-auto w-full">
          {tab === 'open' ? (
            <table className="w-full text-left border-collapse select-none">
              <thead>
                <tr className="bg-surface-container-lowest text-outline font-label-sm text-label-sm uppercase tracking-wider h-7">
                  <th className="py-1 px-space-sm font-medium">Asset / Ticker</th>
                  <th className="py-1 px-space-sm font-medium text-right">Shares</th>
                  <th className="py-1 px-space-sm font-medium text-right">Avg Execution</th>
                  <th className="py-1 px-space-sm font-medium text-right">Current Mark</th>
                  <th className="py-1 px-space-sm font-medium text-right">Market Value</th>
                  <th className="py-1 px-space-sm font-medium text-right">1D Delta</th>
                  <th className="py-1 px-space-sm font-medium text-right">Total Unrealized</th>
                  <th className="py-1 px-space-sm font-medium text-right">Stop / Target Level</th>
                  <th className="py-1 px-space-sm font-medium">Algorithmic Rule</th>
                  <th className="py-1 px-space-sm font-medium text-center">Execution Actions</th>
                </tr>
              </thead>
              <tbody className="text-on-surface font-data-mono-sm text-data-mono-sm">
                {groups.map((g) => <PairGroupRow key={g.title ?? g.text} r={g} onAction={onAction} />)}
                {legs.map((p, i) => <PositionRow key={p.ticker} p={p} i={i} onTrade={onTrade} onRule={() => onAction('inspect')} />)}
                {positions.map((p, i) => <PositionRow key={p.ticker} p={p} i={i + legs.length} onTrade={onTrade} onRule={() => navigate('/auto-trade')} />)}
              </tbody>
              <tfoot>
                <tr className="bg-surface-container-highest/60 font-data-mono-sm text-data-mono-sm text-on-surface font-semibold h-9">
                  <td className="py-1 px-space-sm text-primary">{d.aggregate.label}</td>
                  <td className="py-1 px-space-sm text-right text-outline">{d.aggregate.shares}</td>
                  <td className="py-1 px-space-sm text-right text-outline">-</td>
                  <td className="py-1 px-space-sm text-right text-outline">Marked</td>
                  <td className="py-1 px-space-sm text-right text-primary font-bold text-data-mono-md">{d.aggregate.value}</td>
                  <td className="py-1 px-space-sm text-right text-secondary">{d.aggregate.d1}</td>
                  <td className="py-1 px-space-sm text-right text-secondary font-bold">{d.aggregate.unrealized}</td>
                  <td className="py-1 px-space-sm text-right text-outline">{d.aggregate.cash}</td>
                  <td className="py-1 px-space-sm text-outline">{d.aggregate.hedges}</td>
                  <td className="py-1 px-space-sm text-center text-outline">{d.aggregate.exposure}</td>
                </tr>
              </tfoot>
            </table>
          ) : tab === 'pending' || tab === 'history' ? (
            <table className="w-full text-left font-data-mono-sm text-data-mono-sm">
              <tbody>
                {(tab === 'pending' ? resting.items.map((i) => [i.ticker, i.type, i.detail, i.note]) : ledger.items.map((i) => [i.head, i.at, i.status, i.time])).map((row, i) => (
                  <tr key={i} className={cx('h-9', i % 2 === 0 ? 'bg-surface-container-low' : 'bg-surface-container-lowest/40')}>
                    {row.map((c, j) => <td key={j} className={cx('px-space-sm', j === 0 ? 'font-bold text-on-surface' : 'text-on-surface-variant')}>{c}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="py-space-xl text-center font-data-mono-sm text-data-mono-sm text-outline bg-surface-container-lowest">No {d.tabs.find((t) => t.key === tab).label.toLowerCase()} records in the mock ledger.</div>
          )}
        </div>
        <div className="px-space-sm py-1 bg-surface-container-lowest flex items-center justify-between text-outline font-data-mono-sm text-data-mono-sm">
          <div className="flex items-center gap-space-sm">
            {s?.footnote ? (
              <span className="text-secondary font-bold flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-secondary" />{s.footnote}</span>
            ) : (
              <span>Displaying {visibleCount} of {d.positions.length} active long commitments</span>
            )}
            <span>·</span>
            <span>Quotes refreshed realtime via Direct Feed (OPRA/SIP)</span>
          </div>
          <div className="flex items-center gap-1">
            <span>Rows per page: <strong>25</strong></span>
            <span className="mx-1">|</span>
            <button type="button" className="hover:text-on-surface px-1">←</button>
            <span className="text-on-surface font-bold">1</span>
            <button type="button" className="hover:text-on-surface px-1">→</button>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-space-xs">
        <div className="bg-surface-container-low p-space-sm rounded-lg flex flex-col justify-between shadow-sm">
          <div>
            <div className="flex items-center justify-between mb-space-xs">
              <div className="flex items-center gap-space-xs">
                <Icon name="verified_user" className="text-[16px] text-secondary" />
                <span className="font-headline-sm text-headline-sm text-on-surface">Wash-Sale Shield &amp; Tax</span>
              </div>
              <span className="font-data-mono-sm text-data-mono-sm px-1 bg-secondary/10 text-secondary rounded font-medium">{d.tax.badge}</span>
            </div>
            <div className="space-y-space-xs pt-1">
              {d.tax.rows.map(([k, v, tone]) => (
                <div key={k} className="flex items-center justify-between font-label-sm text-label-sm">
                  <span className="text-on-surface-variant">{k}</span>
                  <span className={cx('font-data-mono-sm text-data-mono-sm', { upBold: 'font-bold text-secondary', defaultBold: 'font-bold text-on-surface', outline: 'text-outline' }[tone])}>{v}</span>
                </div>
              ))}
              <div className="mt-space-sm p-space-xs rounded bg-surface-container flex items-start gap-space-xs">
                <Icon name="check_circle" className="text-[16px] text-secondary shrink-0 mt-0.5" />
                <div className="text-[13px] font-body-sm text-on-surface-variant leading-tight">
                  <strong className="text-on-surface block font-medium">Protection Guardrail Active</strong> {d.tax.guard}
                </div>
              </div>
            </div>
          </div>
          <div className="mt-space-sm pt-space-xs flex items-center justify-between font-data-mono-sm text-data-mono-sm text-outline">
            <span>Accounting Method: <strong>{d.tax.method}</strong></span>
            <Link to="/system" className="text-primary hover:underline">Settings</Link>
          </div>
        </div>
        <RestingPanel r={resting} onCancel={(it) => dispatch(pushToast(it ? `Cancel request sent: ${it.ticker} ${it.type}` : 'Batch action dispatched to OMS'))} />
        <LedgerPanel l={ledger} onLink={onAction} />
      </div>
      {variant && <span className="sr-only">Scenario {variant}</span>}
    </div>
  );
}

export default function PortfolioPage() {
  const { scenario } = useParams();
  const base = useGetPortfolioQuery('ledger');
  const sc = useGetPortfolioScenarioQuery(scenario, { skip: !scenario });
  const query = scenario && (sc.isLoading || sc.isError) ? sc : base;
  return <QueryState query={query}>{() => base.data && <PortfolioView d={base.data} s={scenario ? sc.data : null} variant={scenario} />}</QueryState>;
}
