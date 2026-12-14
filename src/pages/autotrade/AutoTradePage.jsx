import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import Icon from '../../components/common/Icon';
import Rich from '../../components/common/Rich';
import QueryState from '../../components/common/QueryState';
import { useGetAutoTradeQuery, useGetAutoTradeRuleQuery, useToggleRuleMutation } from '../../services/api';
import { openKillSwitchDialog, pushToast, selectUi, setTradingMode } from '../../features/ui/uiSlice';
import { downloadCsv } from '../../utils/csv';
import { cx } from '../../utils/cx';
import InspectModal from './InspectModal';

const BADGE = {
  ack: 'bg-surface-container-high text-primary font-semibold',
  filled: 'bg-secondary-container/20 text-secondary font-semibold',
  filledBold: 'bg-secondary-container/20 text-secondary font-bold',
  rejected: 'bg-error-container/30 text-error font-semibold',
  muted: 'bg-surface-container text-outline font-semibold',
};
const FILTERS = [
  { key: 'all', label: 'All Rules' },
  { key: 'active', label: 'Active Running' },
  { key: 'paused', label: 'Paused' },
  { key: 'today', label: 'Triggered Today', dot: true },
];

function Header({ d, onCreate }) {
  const dispatch = useDispatch();
  const { tradingMode } = useSelector(selectUi);
  const h = d.header;
  return (
    <section className="w-full flex flex-col gap-space-xs mb-space-sm">
      <div className="w-full bg-surface-container-lowest rounded-lg p-space-md flex flex-wrap items-center justify-between gap-space-md">
        <div className="flex flex-col">
          <div className="flex items-center gap-space-xs">
            <span className="font-headline-md text-headline-md tracking-tight text-on-surface font-semibold">{h.title}</span>
            <span className="font-data-mono-sm text-data-mono-sm text-outline px-1.5 py-0.5 rounded bg-surface-container">{h.route}</span>
          </div>
          <div className="flex items-center gap-space-sm mt-0.5">
            <div className="flex items-center gap-space-xs px-2 py-0.5 rounded-full bg-secondary-container/10">
              <span className="w-2 h-2 rounded-full bg-secondary animate-pulse" />
              <span className="font-data-mono-sm text-data-mono-sm font-semibold text-secondary uppercase tracking-wider">{h.status}</span>
            </div>
            <span className="text-outline text-label-sm">·</span>
            <span className="font-data-mono-sm text-data-mono-sm text-on-surface-variant">OMS Latency: <span className="text-secondary font-medium">{h.omsLatency}</span></span>
            <span className="text-outline text-label-sm">·</span>
            <span className="font-data-mono-sm text-data-mono-sm text-on-surface-variant">Tick Feed: <span className="text-primary font-medium">{h.tickFeed}</span></span>
          </div>
        </div>
        <div className="flex items-center flex-wrap gap-space-sm">
          <div className="flex items-center bg-surface-container rounded p-0.5">
            <button type="button" onClick={() => dispatch(setTradingMode('paper'))} className={cx('px-space-md py-1 rounded font-label-md text-label-md flex items-center gap-space-xs', tradingMode === 'paper' ? 'bg-surface-container-high text-primary shadow-sm' : 'text-outline hover:text-on-surface-variant transition-colors')}>
              <span className={cx('w-1.5 h-1.5 rounded-full', tradingMode === 'paper' ? 'bg-primary' : 'bg-outline')} />
              <span>Paper Trading <span className="font-data-mono-sm text-data-mono-sm text-on-surface-variant">{h.paperBalance}</span></span>
            </button>
            <button type="button" onClick={() => dispatch(setTradingMode('live'))} className={cx('px-space-md py-1 rounded font-label-md text-label-md flex items-center gap-space-xs transition-colors', tradingMode === 'live' ? 'bg-tertiary-container text-white shadow-sm' : 'text-outline hover:text-on-surface-variant')}>
              <Icon name={tradingMode === 'live' ? 'lock_open' : 'lock'} className="text-[14px]" />
              <span>Live Broker <span className={cx('font-data-mono-sm text-data-mono-sm', tradingMode === 'live' ? 'text-white/80' : 'text-outline')}>{h.liveBroker}</span></span>
            </button>
          </div>
          <button type="button" onClick={onCreate} className="px-space-md py-1 bg-primary text-on-primary hover:bg-primary-fixed-dim font-headline-sm text-headline-sm rounded flex items-center gap-space-xs shadow-md transition-colors">
            <Icon name="add_circle" className="text-[18px]" />
            <span>+ Create Trading Rule</span>
            <span className="font-data-mono-sm text-data-mono-sm text-on-primary/80 uppercase">6-Step</span>
          </button>
          <button type="button" onClick={() => dispatch(openKillSwitchDialog())} className="px-space-md py-1 bg-error-container hover:bg-tertiary-container text-on-error font-headline-sm text-headline-sm rounded flex items-center gap-space-xs transition-all shadow-md active:scale-95 group">
            <Icon name="bolt" className="text-[18px] group-hover:rotate-12 transition-transform" />
            <span>EMERGENCY HALT</span>
          </button>
        </div>
      </div>
      <div className="w-full bg-surface-container-low rounded-lg px-space-md py-2 flex flex-wrap items-center justify-between gap-space-md">
        <div className="flex items-center gap-space-lg flex-1 min-w-[320px]">
          {[
            { icon: 'shield', iconTone: 'text-tertiary', label: 'Max Daily Loss Guardrail', g: d.guardrails.dailyLoss, valueTone: 'text-tertiary', bar: 'bg-secondary', suffix: ' limit' },
            { icon: 'pie_chart', iconTone: 'text-primary', label: 'Capital Deployed', g: d.guardrails.capital, valueTone: 'text-primary', bar: 'bg-primary-container', suffix: '' },
          ].map((x) => (
            <div key={x.label} className="flex flex-col flex-1 min-w-[200px]">
              <div className="flex items-center justify-between font-label-sm text-label-sm mb-1">
                <span className="text-outline uppercase tracking-wider flex items-center gap-1">
                  <Icon name={x.icon} className={cx('text-[14px]', x.iconTone)} /> {x.label}
                </span>
                <span className="font-data-mono-sm text-data-mono-sm text-on-surface">
                  <span className={cx('font-semibold', x.valueTone)}>{x.g.used}</span> / {x.g.limit}{x.suffix} <span className="text-outline">({x.g.pct.toFixed(1)}%)</span>
                </span>
              </div>
              <div className="w-full h-1.5 bg-surface-container-highest rounded-full overflow-hidden">
                <div className={cx('h-full rounded-full', x.bar)} style={{ width: `${x.g.pct}%` }} />
              </div>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-space-sm pl-space-md">
          <div className="flex items-center gap-space-xs bg-surface-container px-space-sm py-1 rounded">
            <span className="w-2 h-2 rounded-full bg-primary animate-ping" />
            <span className="font-data-mono-sm text-data-mono-sm text-outline">RESTING ORDERS:</span>
            <span className="font-data-mono-sm text-data-mono-sm text-on-surface font-semibold">{d.guardrails.resting}</span>
          </div>
          <div className="flex items-center gap-space-xs bg-surface-container px-space-sm py-1 rounded">
            <Icon name="verified_user" className="text-[14px] text-secondary" />
            <span className="font-data-mono-sm text-data-mono-sm text-outline">AUTO-HEDGE:</span>
            <span className="font-data-mono-sm text-data-mono-sm text-secondary font-medium">{d.guardrails.autoHedge}</span>
          </div>
        </div>
      </div>
    </section>
  );
}

function Kpis({ k, rulesCount }) {
  const card = 'bg-surface-container-low p-space-md rounded-lg flex flex-col justify-between hover:bg-surface-container transition-colors';
  const head = (label, icon, tone) => (
    <div className="flex items-center justify-between text-outline font-label-sm text-label-sm uppercase tracking-wider mb-1">
      <span>{label}</span>
      <Icon name={icon} className={cx('text-[16px]', tone)} />
    </div>
  );
  const foot = 'flex items-center justify-between font-data-mono-sm text-data-mono-sm text-outline mt-2 pt-1.5 bg-surface-container/50 px-1.5 py-0.5 rounded';
  return (
    <section className="w-full grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-space-xs mb-space-sm">
      <div className={card}>
        {head('Active Rules', 'schema', 'text-primary')}
        <div className="flex items-baseline gap-space-xs">
          <span className="font-data-mono-lg text-data-mono-lg font-bold text-on-surface">{rulesCount ?? k.rules.value}</span>
          <span className="font-data-mono-sm text-data-mono-sm text-secondary font-medium">Running</span>
        </div>
        <div className={foot}><span>{k.rules.paper}</span><span className="text-primary font-medium">{k.rules.live}</span></div>
      </div>
      <div className={card}>
        {head('30D Execution Total', 'swap_calls', 'text-secondary')}
        <div className="flex items-baseline gap-space-xs">
          <span className="font-data-mono-lg text-data-mono-lg font-bold text-on-surface">{k.executions.value}</span>
          <span className="font-data-mono-sm text-data-mono-sm text-on-surface-variant">Executed</span>
        </div>
        <div className={foot}>
          <span>Win Rate: <span className="text-secondary font-medium">{k.executions.winRate}</span></span>
          <span>PF: <span className="text-secondary font-medium">{k.executions.pf}</span></span>
        </div>
      </div>
      <div className={card}>
        {head('Realized Auto P&L', 'trending_up', 'text-secondary')}
        <div className="flex items-baseline justify-between">
          <span className="font-data-mono-lg text-data-mono-lg font-bold text-secondary">{k.pnl.value}</span>
          <span className="font-data-mono-sm text-data-mono-sm text-secondary font-semibold">{k.pnl.pct}</span>
        </div>
        <div className="w-full h-4 mt-2 flex items-end">
          <svg className="w-full h-full text-secondary" preserveAspectRatio="none" viewBox="0 0 120 20">
            <path d={k.pnl.spark} fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
          </svg>
        </div>
      </div>
      <div className={card}>
        {head('Trailing Stops', 'lock_clock', 'text-primary')}
        <div className="flex items-baseline gap-space-xs">
          <span className="font-data-mono-lg text-data-mono-lg font-bold text-on-surface">{k.trailing.value}</span>
          <span className="font-data-mono-sm text-data-mono-sm text-secondary font-medium">Protected</span>
        </div>
        <div className={foot}><span>Avg Trailing Gap</span><span className="text-on-surface font-medium">{k.trailing.gap}</span></div>
      </div>
      <div className={card}>
        {head('OMS Integrity & Slip', 'verified', 'text-secondary')}
        <div className="flex items-baseline gap-space-xs">
          <span className="font-data-mono-lg text-data-mono-lg font-bold text-secondary">{k.oms.failed}</span>
          <span className="font-data-mono-sm text-data-mono-sm text-outline">{k.oms.total}</span>
        </div>
        <div className={foot}><span>Avg Slippage</span><span className="text-secondary font-medium">{k.oms.slippage}</span></div>
      </div>
    </section>
  );
}

function ActionButton({ kind, onClick }) {
  const icon = 'p-1 rounded bg-surface-container hover:bg-surface-container-high text-on-surface-variant transition-colors';
  const spec = {
    pause: { cls: cx(icon, 'hover:text-primary'), icon: 'pause', title: 'Pause Rule' },
    edit: { cls: cx(icon, 'hover:text-on-surface'), icon: 'edit', title: 'Edit Configuration' },
    history: { cls: icon, icon: 'history', title: 'View Log Audit' },
    exit: { cls: 'px-2 py-0.5 rounded bg-surface-container hover:bg-tertiary-container hover:text-on-error text-tertiary font-label-sm text-label-sm flex items-center gap-1 transition-colors', icon: 'logout', label: 'Exit', title: 'Force Market Exit' },
    resume: { cls: 'px-2 py-0.5 rounded bg-surface-container hover:bg-surface-container-high text-primary font-label-sm text-label-sm flex items-center gap-1 transition-colors', icon: 'play_arrow', label: 'Resume', title: 'Resume Rule' },
    margin: { cls: 'px-2 py-0.5 rounded bg-surface-container text-outline hover:text-on-surface font-label-sm text-label-sm flex items-center gap-1 transition-colors', icon: 'lock_open', label: 'Enable Margin' },
    inspect: { cls: 'px-2 py-1 rounded bg-primary text-on-primary hover:bg-primary-fixed-dim font-label-sm text-label-sm font-semibold flex items-center gap-1 shadow-sm transition-colors', icon: 'tune', label: 'Inspect Pipeline', title: 'Inspect & Configure Rule' },
    unwind: { cls: 'px-2 py-0.5 rounded bg-surface-container-high hover:bg-tertiary-container hover:text-on-error text-tertiary font-label-sm text-label-sm flex items-center gap-1 transition-colors', icon: 'close', label: 'Unwind', title: 'Force Unwind Pairs Position' },
    audit: { cls: 'px-2 py-1 rounded bg-surface-container-high hover:bg-surface-bright text-primary font-label-sm text-label-sm font-semibold flex items-center gap-1 shadow-sm transition-colors', icon: 'assignment', label: 'Audit Post-Trade', title: 'Inspect Settled Pipeline' },
    clone: { cls: 'px-2 py-0.5 rounded bg-surface-container hover:bg-surface-container-high text-on-surface-variant font-label-sm text-label-sm flex items-center gap-1 transition-colors', icon: 'content_copy', label: 'Clone', title: 'Clone & Re-Deploy Rule' },
  }[kind];
  return (
    <button type="button" className={spec.cls} title={spec.title} onClick={onClick}>
      <Icon name={spec.icon} className={spec.label ? 'text-[14px]' : 'text-[16px]'} />
      {spec.label && <span>{spec.label}</span>}
    </button>
  );
}

function RuleCard({ r, onAction }) {
  const paused = r.state === 'paused';
  const settled = r.state === 'settled';
  const muted = paused || settled;
  const container = r.focus
    ? 'bg-surface-container ring-1 ring-primary/40 shadow-md'
    : settled
      ? 'bg-surface-container-low/70 border border-outline-variant/30'
      : paused
        ? 'bg-surface-container-low/70 opacity-85 hover:opacity-100'
        : 'bg-surface-container-low hover:bg-surface-container';
  const statusCls = settled
    ? 'bg-surface-container-high text-outline'
    : paused
      ? r.pauseKind === 'risk' ? 'bg-error-container/30 text-error' : 'bg-surface-container-high text-outline'
      : 'bg-secondary-container/20 text-secondary';
  const chipCls = r.chipStyle === 'focus' ? 'bg-surface-container-high text-primary-fixed-dim border border-primary/20' : muted ? 'bg-surface-container text-on-surface-variant' : 'bg-surface-container-high text-on-surface-variant';
  return (
    <div className={cx('w-full rounded-lg p-space-md transition-colors relative overflow-hidden group', container)}>
      <div className={cx('absolute left-0 top-0 bottom-0', r.focus || settled ? 'w-1.5' : 'w-1', muted ? 'bg-outline' : 'bg-secondary')} />
      <div className="flex flex-col gap-space-sm pl-1.5">
        <div className="flex flex-wrap items-center justify-between gap-space-xs">
          <div className="flex items-center gap-space-sm flex-wrap">
            <span className={cx('font-data-mono-md text-data-mono-md font-bold', muted ? 'text-outline' : 'text-primary')}>#{r.id}</span>
            <span className="font-headline-sm text-headline-sm text-on-surface font-semibold">{r.name}</span>
            <span className={cx('px-2 py-0.5 rounded font-label-sm text-label-sm', chipCls)}><Rich value={r.chip} /></span>
            <span className={cx('px-1.5 py-0.5 rounded font-data-mono-sm text-data-mono-sm uppercase font-semibold', statusCls, r.statusDot && 'flex items-center gap-1')}>
              {r.statusDot && <span className={cx('w-1.5 h-1.5 rounded-full', settled ? 'bg-outline' : 'bg-secondary animate-pulse')} />}
              {r.status}
            </span>
          </div>
          <div className="flex items-center gap-space-xs flex-wrap">
            {r.pnl && <span className={cx('font-data-mono-sm text-data-mono-sm text-secondary mr-2', r.focus || settled ? 'font-bold' : 'font-medium')}>{r.pnl}</span>}
            {r.actions.map((a) => <ActionButton key={a} kind={a} onClick={() => onAction(a, r)} />)}
          </div>
        </div>
        <div className={cx('grid grid-cols-1 md:grid-cols-3 gap-space-sm p-space-sm rounded', muted ? 'bg-surface-container-lowest/80' : 'bg-surface-container-lowest')}>
          {r.grid.map((g) => (
            <div key={g.label} className="flex flex-col min-w-0">
              <div className="flex items-center justify-between">
                <span className="font-label-sm text-label-sm text-outline uppercase tracking-wider">{g.label}</span>
                {g.side && <span className={cx('font-data-mono-sm text-data-mono-sm', { up: 'text-secondary', primary: 'text-primary', muted: 'text-on-surface-variant', outline: 'text-outline' }[g.side[1]])}>{g.side[0]}</span>}
              </div>
              <p className={cx('font-data-mono-sm text-data-mono-sm mt-0.5 truncate', g.tone === 'error' ? 'text-error' : g.tone === 'outline' || paused ? 'text-outline' : 'text-on-surface')} title={g.title}>
                <Rich value={g.text} />
              </p>
            </div>
          ))}
        </div>
        {r.footer && (
          <div className="flex items-center justify-between font-data-mono-sm text-data-mono-sm text-outline pt-0.5">
            <div className="flex items-center gap-space-md flex-wrap">
              {r.footer.map((f, i) => <span key={i} className={i === 1 && r.footer.length === 3 ? 'text-on-surface-variant' : undefined}><Rich value={f} /></span>)}
            </div>
            <span><Rich value={r.footerRight} /></span>
          </div>
        )}
      </div>
    </div>
  );
}

function StreamItem({ s }) {
  return (
    <div className="bg-surface-container-low hover:bg-surface-container p-space-sm rounded transition-colors flex flex-col gap-1">
      <div className="flex items-center justify-between text-outline">
        {s.live ? (
          <span className="text-secondary font-medium flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-pulse" />
            {s.time}
          </span>
        ) : (
          <span className={cx('font-medium', s.timeTone === 'outline' ? 'text-outline' : 'text-primary')}>{s.time}</span>
        )}
        <span className={cx('px-1.5 rounded', BADGE[s.badge[1]])}>{s.badge[0]}</span>
      </div>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1">
          <span className="font-bold text-on-surface">{s.ticker}</span>
          <Rich value={[s.action]} />
          {s.qty && <span className="text-on-surface">{s.qty}</span>}
        </div>
        <Rich value={[s.value]} />
      </div>
      {s.note && <p className={cx('text-label-sm truncate', s.noteTone === 'error' ? 'text-error' : s.noteTone === 'muted' ? 'text-on-surface-variant' : 'text-outline')}><Rich value={s.note} /></p>}
      {s.meta && (
        <div className="flex items-center justify-between text-outline text-label-sm">
          {s.meta.map((m, i) => <span key={i}><Rich value={m} /></span>)}
        </div>
      )}
    </div>
  );
}

function AutoTradeView({ d, rulePayload, phase }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [toggleRule] = useToggleRuleMutation();
  const [filter, setFilter] = useState('all');
  const [overrides, setOverrides] = useState({});
  // The view is keyed by rule + phase, so the modal re-opens whenever the scenario changes.
  const [modalOpen, setModalOpen] = useState(Boolean(rulePayload));

  const scenario = rulePayload?.phases[phase];
  const rules = useMemo(() => {
    const base = scenario ? [scenario.rule, ...d.rules] : d.rules;
    return base.map((r) => (overrides[r.id] ? { ...r, ...overrides[r.id] } : r));
  }, [d.rules, scenario, overrides]);
  const stream = scenario ? [...scenario.stream, ...d.stream] : d.stream;

  const counts = {
    all: rules.length,
    active: rules.filter((r) => r.state === 'active').length,
    paused: rules.filter((r) => r.state === 'paused').length,
    today: rules.filter((r) => r.triggeredToday || r.id === 'AT-042').length,
  };
  const visible = rules.filter((r) =>
    filter === 'all' ? true : filter === 'today' ? r.triggeredToday || r.id === 'AT-042' : r.state === filter,
  );

  const setRuleState = async (r, state) => {
    const paused = state === 'paused';
    setOverrides((o) => ({
      ...o,
      [r.id]: paused
        ? { state: 'paused', pauseKind: 'manual', status: 'Paused · Manual Hold', actions: ['resume', 'edit'] }
        : { state: 'active', status: 'Active · Resumed', actions: ['pause', 'edit', 'history'] },
    }));
    await toggleRule({ id: r.id, state });
    dispatch(pushToast(`Rule #${r.id} ${paused ? 'paused' : 'resumed'}`, paused ? 'down' : 'up'));
  };

  const onAction = (action, r) => {
    switch (action) {
      case 'pause': return setRuleState(r, 'paused');
      case 'resume': return setRuleState(r, 'active');
      case 'inspect':
      case 'audit': return setModalOpen(true);
      case 'unwind': return navigate(`/auto-trade/${r.id}/settled`);
      case 'clone': return navigate('/auto-trade/AT-052');
      case 'exit': return dispatch(pushToast(`Market exit submitted for #${r.id} (150 NVDA @ MKT)`, 'down'));
      case 'margin': return dispatch(pushToast('Margin requires a live Alpaca account with Reg-T approval'));
      case 'edit': return dispatch(pushToast(`Opening #${r.id} configuration in rule builder`));
      default: return dispatch(pushToast(`Order log for #${r.id} exported to audit trail`));
    }
  };

  const scrollToBuilder = () => document.getElementById('wizard-preview')?.scrollIntoView({ behavior: 'smooth' });

  return (
    <div className="flex flex-col w-full">
      <Header d={d} onCreate={scrollToBuilder} />
      <Kpis k={d.kpis} rulesCount={scenario?.rulesCount} />
      <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-space-sm mb-space-sm">
        <section className="lg:col-span-8 flex flex-col gap-space-xs">
          <div className="w-full bg-surface-container-low rounded-lg p-space-md flex flex-wrap items-center justify-between gap-space-sm">
            <div className="flex items-center gap-space-sm">
              <Icon name="tune" className="text-primary text-[20px]" />
              <span className="font-headline-sm text-headline-sm text-on-surface font-semibold">Active Algorithmic Rules</span>
              <span className="px-1.5 py-0.5 rounded bg-surface-container font-data-mono-sm text-data-mono-sm text-primary">{rules.length} Configured</span>
            </div>
            <div className="flex items-center bg-surface-container rounded p-0.5 gap-0.5">
              {FILTERS.map((f) => (
                <button key={f.key} type="button" onClick={() => setFilter(f.key)} className={cx('px-space-sm py-0.5 rounded font-label-sm text-label-sm', f.key === filter ? 'bg-surface-container-high text-primary font-semibold' : 'text-outline hover:text-on-surface', f.dot && 'flex items-center gap-1')}>
                  {f.dot && <span className="w-1.5 h-1.5 rounded-full bg-secondary" />}
                  <span>{f.label} ({counts[f.key]})</span>
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-space-xs">
            {visible.map((r) => <RuleCard key={r.id} r={r} onAction={onAction} />)}
          </div>
        </section>
        <section className="lg:col-span-4 flex flex-col gap-space-xs">
          <div className="w-full bg-surface-container-low rounded-lg p-space-md flex items-center justify-between">
            <div className="flex items-center gap-space-sm">
              <Icon name="rss_feed" className="text-secondary text-[20px]" />
              <span className="font-headline-sm text-headline-sm text-on-surface font-semibold">Live Execution Stream</span>
            </div>
            <div className="flex items-center gap-1 font-data-mono-sm text-data-mono-sm text-secondary bg-surface-container px-2 py-0.5 rounded">
              <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-ping" />
              <span>DISPATCH FEED</span>
            </div>
          </div>
          <div className="w-full bg-surface-container-lowest rounded-lg p-space-sm flex flex-col gap-space-xs flex-1 font-data-mono-sm text-data-mono-sm">
            {stream.map((s) => <StreamItem key={s.time + s.ticker} s={s} />)}
            <div className="mt-auto pt-space-xs flex items-center justify-between font-label-sm text-label-sm text-outline">
              <button
                type="button"
                onClick={() => downloadCsv('execution-stream.csv', ['Time', 'Status', 'Ticker', 'Action', 'Value'], stream.map((s) => [s.time, s.badge[0], s.ticker, s.action[0], s.value[0]]))}
                className="text-primary hover:underline flex items-center gap-1"
              >
                <Icon name="download" className="text-[14px]" />
                <span>Export CSV Audit</span>
              </button>
              <span>Auto-Scroll: ON</span>
            </div>
          </div>
        </section>
      </div>
      <section className="w-full bg-surface-container-low rounded-lg p-space-md flex flex-col gap-space-md mb-space-sm" id="wizard-preview">
        <div className="flex flex-wrap items-center justify-between gap-space-sm pb-space-xs">
          <div className="flex items-center gap-space-sm">
            <Icon name="auto_fix_high" className="text-primary text-[22px]" />
            <div className="flex flex-col">
              <span className="font-headline-sm text-headline-sm text-on-surface font-semibold">Algorithmic Rule Builder Architecture</span>
              <span className="font-label-sm text-label-sm text-outline">6-Step deterministic verification pipeline before dispatching live capital</span>
            </div>
          </div>
          <button type="button" onClick={() => navigate('/auto-trade/AT-051')} className="px-space-md py-1 bg-surface-container-high hover:bg-surface-bright text-primary font-label-md text-label-md rounded flex items-center gap-space-xs transition-colors">
            <Icon name="open_in_new" className="text-[16px]" />
            <span>Launch Fullscreen Wizard Modal</span>
          </button>
        </div>
        <div className="w-full grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-space-xs">
          {d.builder.steps.map((s) => (
            <div key={s.step} className={cx('rounded p-space-sm flex flex-col gap-1 relative overflow-hidden', s.guard ? 'bg-surface-container-high shadow-sm' : 'bg-surface-container group')}>
              <div className={cx('flex items-center justify-between font-data-mono-sm text-data-mono-sm', s.guard ? 'text-secondary' : 'text-primary')}>
                <span>{s.step}</span>
                <Icon name={s.guard ? 'shield' : 'check_circle'} className={cx('text-[14px] text-secondary', s.guard && 'animate-pulse')} />
              </div>
              <span className="font-headline-sm text-headline-sm text-on-surface font-semibold">{s.title}</span>
              <span className={cx('font-body-sm text-body-sm truncate', s.guard ? 'text-secondary' : 'text-outline')}>{s.text}</span>
            </div>
          ))}
        </div>
        <div className="w-full bg-surface-container-lowest p-space-md rounded-lg flex flex-wrap items-center justify-between gap-space-md">
          <div className="flex items-center gap-space-xs text-outline font-label-sm text-label-sm uppercase tracking-wider">
            <Icon name="verified_user" className="text-secondary text-[18px]" />
            <span>Active Execution Guardrails:</span>
          </div>
          <div className="flex flex-wrap items-center gap-space-md">
            {d.builder.guardrails.map(([k, v]) => (
              <div key={k} className="flex items-center gap-1.5 font-data-mono-sm text-data-mono-sm text-on-surface">
                <span className="w-2 h-2 rounded-full bg-secondary" />
                <span>{k}<strong className="text-secondary">{v}</strong></span>
              </div>
            ))}
          </div>
        </div>
      </section>
      {scenario && modalOpen && (
        <InspectModal rule={rulePayload} m={scenario.modal} phase={phase} onClose={() => setModalOpen(false)} />
      )}
    </div>
  );
}

export default function AutoTradePage() {
  const { ruleId, phase = 'active' } = useParams();
  const engine = useGetAutoTradeQuery('engine');
  const rule = useGetAutoTradeRuleQuery(ruleId, { skip: !ruleId });
  const query = ruleId && rule.isLoading ? rule : engine;
  return (
    <QueryState query={query}>
      {() =>
        engine.data && (
          <AutoTradeView
            key={`${ruleId ?? 'engine'}-${phase}-${Boolean(rule.data)}`}
            d={engine.data}
            rulePayload={ruleId ? rule.data : null}
            phase={phase === 'settled' ? 'settled' : 'active'}
          />
        )}
    </QueryState>
  );
}
