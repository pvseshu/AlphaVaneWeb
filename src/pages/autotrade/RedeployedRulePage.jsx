import { useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import Icon from '../../components/common/Icon';
import QueryState from '../../components/common/QueryState';
import { useGetAutoTradeRuleQuery, useToggleRuleMutation } from '../../services/api';
import { openKillSwitchDialog, pushToast, selectUi } from '../../features/ui/uiSlice';
import { cx } from '../../utils/cx';

const STATUS_CHIP = {
  ARMED: 'bg-secondary-container/20 text-secondary font-bold tracking-wider',
  ARCHIVED: 'bg-surface-container-high text-on-surface-variant font-medium',
  PAUSED: 'bg-surface-container-high text-tertiary-fixed-dim font-medium',
};

function StepHeader({ n, title, badge, badgeTone = 'up', hot }) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-space-xs">
        <span className={cx('w-5 h-5 rounded-full font-data-mono-sm text-[13px] font-bold flex items-center justify-center', hot ? 'bg-secondary text-surface-container-lowest' : 'bg-secondary/20 text-secondary')}>{n}</span>
        <span className={cx('font-headline-sm text-headline-sm', hot ? 'font-bold text-secondary' : 'font-semibold text-on-surface')}>{title}</span>
      </div>
      {hot ? (
        <span className="px-2 py-0.5 rounded bg-secondary text-surface-container-lowest font-data-mono-sm text-[12px] font-bold uppercase tracking-wide">{badge}</span>
      ) : (
        <span className={cx('font-data-mono-sm text-[12px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded', badgeTone === 'primary' ? 'text-primary bg-primary/10' : 'text-secondary bg-secondary/10')}>{badge}</span>
      )}
    </div>
  );
}

function RedeployedView({ d }) {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { killSwitchEngaged } = useSelector(selectUi);
  const [toggleRule, { isLoading }] = useToggleRuleMutation();
  const b = d.banner;
  const r = d.rule;
  const p = d.pipeline;
  const armed = !killSwitchEngaged;

  const triggerTest = async () => {
    await toggleRule({ id: d.id, action: 'manual-trigger-test' });
    dispatch(pushToast(`Manual trigger test for #${d.id}: both legs routed in 2.9ms (paper, no fill)`, 'up'));
  };

  return (
    <div className="flex flex-col w-full space-y-gutter">
      <div className="relative overflow-hidden rounded-lg bg-surface-container-high p-space-md shadow-xl">
        <div className="absolute -right-16 -top-16 w-56 h-56 bg-secondary-container/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -left-12 -bottom-12 w-48 h-48 bg-primary/10 rounded-full blur-2xl pointer-events-none" />
        <div className="relative flex flex-col xl:flex-row xl:items-center justify-between gap-space-md z-10">
          <div className="flex items-start gap-space-md">
            <div className="flex-shrink-0 w-9 h-9 rounded bg-secondary-container/20 flex items-center justify-center text-secondary-container">
              <Icon name="rocket_launch" className="text-[22px]" />
            </div>
            <div className="flex flex-col min-w-0">
              <div className="flex flex-wrap items-center gap-space-sm mb-1">
                <span className={cx('px-space-sm py-0.5 rounded font-data-mono-sm text-data-mono-sm uppercase font-semibold', armed ? 'bg-secondary-container/20 text-secondary' : 'bg-error-container/30 text-error')}>
                  {armed ? b.status : `#${d.id} DISARMED — GLOBAL KILL SWITCH ENGAGED`}
                </span>
                <span className="px-space-sm py-0.5 rounded font-data-mono-sm text-data-mono-sm bg-primary/20 text-primary uppercase">{b.calibration}</span>
                <span className="font-data-mono-sm text-data-mono-sm text-outline flex items-center gap-1">
                  <span className={cx('inline-block w-1.5 h-1.5 rounded-full', armed ? 'bg-secondary animate-ping' : 'bg-outline')} /> {armed ? b.scan : 'FEED PAUSED'}
                </span>
              </div>
              <p className="font-body-sm text-body-sm text-on-surface-variant flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="font-semibold text-on-surface">Trailing Ratchet:</span>
                <span className="text-tertiary-fixed-dim line-through font-data-mono-sm">{b.ratchetFrom}</span>
                <span className="text-secondary font-data-mono-sm font-bold">{b.ratchetTo}</span>
                <span className="text-outline">|</span>
                <span>Johansen 2-State Kalman β: <span className="font-data-mono-sm text-primary font-medium">{b.beta}</span></span>
                <span className="text-outline">|</span>
                <span>Routing: <span className="font-data-mono-sm text-on-surface font-medium">{b.routing}</span></span>
                <span className="text-outline">|</span>
                <span>Target Base: <span className="font-data-mono-sm text-secondary font-semibold">{b.notional}</span></span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-space-xs self-start xl:self-center flex-shrink-0">
            <button type="button" onClick={() => navigate('/system')} className="px-space-md py-1.5 rounded bg-surface-container-low hover:bg-surface-bright text-primary font-label-sm text-label-sm flex items-center gap-1.5 transition-colors">
              <Icon name="monitoring" className="text-[16px]" />
              <span>Telemetry</span>
            </button>
            <button type="button" onClick={() => navigate(`/strategy-lab/post-mortem/${d.parent}`)} className="px-space-md py-1.5 rounded bg-surface-container-low hover:bg-surface-bright text-on-surface font-label-sm text-label-sm flex items-center gap-1.5 transition-colors">
              <Icon name="receipt_long" className="text-[16px]" />
              <span>Audit Trail</span>
            </button>
            <button type="button" onClick={() => dispatch(openKillSwitchDialog())} className="px-space-md py-1.5 rounded bg-error-container hover:bg-tertiary-container text-on-error font-label-sm text-label-sm font-bold flex items-center gap-1.5 transition-colors shadow-sm">
              <Icon name="power_settings_new" className="text-[16px]" />
              <span>Disarm / Kill Switch</span>
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-space-sm bg-surface-container-low p-space-sm rounded-lg">
        <div className="flex items-center gap-space-md">
          <div className="flex items-center gap-space-xs">
            <Icon name="smart_toy" className="text-secondary text-[20px]" />
            <span className="font-headline-sm text-headline-sm font-semibold tracking-tight text-on-surface">Auto-Execution Controller</span>
          </div>
          <span className="font-data-mono-sm text-data-mono-sm px-2 py-0.5 rounded bg-surface-container text-on-surface-variant">{d.controller.engine}</span>
          <div className="hidden sm:flex items-center gap-1.5 text-secondary text-label-sm font-label-sm">
            <span className="w-2 h-2 rounded-full bg-secondary" />
            <span>{d.controller.monitored}</span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-space-xs">
          <button type="button" disabled={isLoading} onClick={triggerTest} className="px-space-sm py-1 rounded bg-surface-container text-on-surface hover:text-primary hover:bg-surface-container-high font-label-sm text-label-sm flex items-center gap-1 transition-colors disabled:opacity-60">
            <Icon name={isLoading ? 'progress_activity' : 'play_circle'} className={cx('text-[16px]', isLoading && 'animate-spin')} />
            <span>Manual Trigger Test</span>
          </button>
          <button type="button" onClick={() => navigate('/strategy-lab/post-mortem/AT-051')} className="px-space-sm py-1 rounded bg-surface-container text-on-surface hover:text-primary hover:bg-surface-container-high font-label-sm text-label-sm flex items-center gap-1 transition-colors">
            <Icon name="tune" className="text-[16px]" />
            <span>Adjust Params</span>
          </button>
          <button type="button" onClick={() => navigate('/strategy-lab')} className="px-space-sm py-1 rounded bg-primary-container text-on-primary-container hover:bg-primary font-label-sm text-label-sm font-semibold flex items-center gap-1 transition-colors">
            <Icon name="biotech" className="text-[16px]" />
            <span>View in Strategy Lab</span>
          </button>
          <button type="button" onClick={() => navigate('/portfolio/AT-052')} className="px-space-sm py-1 rounded bg-surface-container text-outline hover:text-on-surface hover:bg-surface-container-high font-label-sm text-label-sm flex items-center gap-1 transition-colors">
            <Icon name="account_balance_wallet" className="text-[16px]" />
            <span>Ledger</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-space-gutter items-start">
        <div className="xl:col-span-7 flex flex-col space-y-gutter">
          <div className="relative rounded-lg bg-surface-container p-space-md shadow-lg overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-secondary via-primary to-secondary-container" />
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm pb-space-sm">
              <div className="flex items-center gap-space-sm">
                <span className="px-space-sm py-1 rounded bg-secondary-container/20 text-secondary font-data-mono-lg text-data-mono-lg font-bold">#{d.id}</span>
                <div>
                  <div className="flex items-center gap-space-xs">
                    <span className="font-headline-sm text-headline-sm font-bold text-on-surface">{r.name}</span>
                    <span className="relative flex h-2.5 w-2.5">
                      {armed && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-secondary opacity-75" />}
                      <span className={cx('relative inline-flex rounded-full h-2.5 w-2.5', armed ? 'bg-secondary' : 'bg-outline')} />
                    </span>
                  </div>
                  <span className="font-body-sm text-body-sm text-outline">{r.archetype}</span>
                </div>
              </div>
              <div className="flex items-center gap-space-xs self-start sm:self-auto">
                <span className={cx('px-space-sm py-0.5 rounded font-data-mono-sm text-data-mono-sm uppercase tracking-wider font-semibold', armed ? 'bg-secondary/15 text-secondary' : 'bg-error-container/30 text-error')}>{armed ? 'ACTIVE / ARMED' : 'DISARMED'}</span>
                <span className="px-space-sm py-0.5 rounded font-data-mono-sm text-data-mono-sm uppercase tracking-wider font-medium bg-surface-container-high text-on-surface-variant">CLONED #{d.parent}</span>
              </div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-space-xs py-space-sm">
              <div className="bg-surface-container-low p-space-sm rounded">
                <span className="font-label-sm text-label-sm uppercase text-outline">Spread Z-Score</span>
                <div className="flex items-baseline gap-space-xs mt-0.5">
                  <span className="font-data-mono-lg text-data-mono-lg font-bold text-primary">{r.z.value}</span>
                  <span className="font-data-mono-sm text-data-mono-sm text-on-surface-variant">{r.z.label}</span>
                </div>
                <div className="w-full bg-surface-container-high h-1 rounded-full mt-1.5 overflow-hidden">
                  <div className="bg-primary h-full rounded-full" style={{ width: `${r.z.pct}%` }} />
                </div>
              </div>
              <div className="bg-surface-container-low p-space-sm rounded">
                <span className="font-label-sm text-label-sm uppercase text-outline">Trigger Band</span>
                <div className="flex items-baseline gap-space-xs mt-0.5">
                  <span className="font-data-mono-lg text-data-mono-lg font-bold text-on-surface">{r.band.value}</span>
                  <span className="font-data-mono-sm text-data-mono-sm text-outline">Target</span>
                </div>
                <span className="font-body-sm text-body-sm text-on-surface-variant mt-0.5 block truncate">{r.band.note}</span>
              </div>
              <div className="p-space-sm rounded bg-gradient-to-br from-surface-container-low via-surface-container-low to-secondary/5">
                <div className="flex items-center justify-between">
                  <span className="font-label-sm text-label-sm uppercase text-secondary font-semibold">Calibrated Ratchet</span>
                  <Icon name="auto_fix_high" className="text-secondary text-[14px]" />
                </div>
                <div className="flex items-baseline gap-space-xs mt-0.5">
                  <span className="font-data-mono-lg text-data-mono-lg font-bold text-secondary">{r.ratchet.value}</span>
                  <span className="font-data-mono-sm text-data-mono-sm text-outline line-through">{r.ratchet.old}</span>
                </div>
                <span className="font-body-sm text-body-sm text-secondary-container mt-0.5 block truncate">{r.ratchet.note}</span>
              </div>
              <div className="bg-surface-container-low p-space-sm rounded">
                <span className="font-label-sm text-label-sm uppercase text-outline">Max Excursion Loss</span>
                <div className="flex items-baseline gap-space-xs mt-0.5">
                  <span className="font-data-mono-lg text-data-mono-lg font-bold text-tertiary">{r.maxLoss.value}</span>
                  <span className="font-data-mono-sm text-data-mono-sm text-outline">Cap</span>
                </div>
                <span className="font-body-sm text-body-sm text-tertiary-fixed-dim mt-0.5 block truncate">{r.maxLoss.note}</span>
              </div>
            </div>
            <div className="mt-space-xs p-space-sm rounded bg-surface-container-low flex flex-col md:flex-row md:items-center justify-between gap-space-sm">
              <div className="flex items-center gap-space-md">
                <div className="flex flex-col">
                  <span className="font-label-sm text-label-sm text-outline uppercase">Allocated Gross</span>
                  <span className="font-data-mono-md text-data-mono-md font-bold text-on-surface">{r.gross}</span>
                </div>
                <div className="h-6 w-px bg-surface-container-highest" />
                <div className="flex flex-col">
                  <span className="font-label-sm text-label-sm text-outline uppercase">Leg 1: AAPL (Long)</span>
                  <span className="font-data-mono-md text-data-mono-md text-secondary">{r.leg1}</span>
                </div>
                <div className="h-6 w-px bg-surface-container-highest" />
                <div className="flex flex-col">
                  <span className="font-label-sm text-label-sm text-outline uppercase">Leg 2: QQQ (Short)</span>
                  <span className="font-data-mono-md text-data-mono-md text-tertiary">{r.leg2}</span>
                </div>
              </div>
              <div className="flex items-center gap-space-xs">
                <span className="font-data-mono-sm text-data-mono-sm px-2 py-1 rounded bg-surface-container-high text-primary">{r.tags[0]}</span>
                <span className="font-data-mono-sm text-data-mono-sm px-2 py-1 rounded bg-surface-container-high text-secondary">{r.tags[1]}</span>
              </div>
            </div>
          </div>

          <div className="rounded-lg bg-surface-container p-space-md shadow-md space-y-space-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-space-sm">
                <Icon name="timeline" className="text-primary text-[18px]" />
                <span className="font-headline-sm text-headline-sm font-semibold text-on-surface">Spread Z-Score Real-Time Phase Space</span>
              </div>
              <div className="flex items-center gap-space-md font-data-mono-sm text-data-mono-sm">
                <div className="flex items-center gap-1.5"><span className="w-2.5 h-0.5 bg-error" /><span className="text-outline">Upper Trigger (+2.0σ)</span></div>
                <div className="flex items-center gap-1.5"><span className="w-2.5 h-0.5 bg-secondary" /><span className="text-outline">Ratchet Lock (+1.8σ)</span></div>
                <div className="flex items-center gap-1.5"><span className="w-2.5 h-0.5 bg-primary" /><span className="text-outline">Equilibrium (0.0σ)</span></div>
              </div>
            </div>
            <div className="relative w-full h-44 bg-surface-container-lowest rounded p-space-xs overflow-hidden flex flex-col justify-between">
              <div className="absolute inset-0 flex flex-col justify-between p-3 pointer-events-none opacity-20">
                <div className="border-b border-outline-variant w-full" />
                <div className="border-b border-outline-variant w-full" />
                <div className="border-b border-dashed border-primary w-full" />
                <div className="border-b border-outline-variant w-full" />
                <div className="border-b border-outline-variant w-full" />
              </div>
              <div className="absolute left-0 right-0 top-[20%] border-t border-dashed border-tertiary-container/60 pointer-events-none z-0">
                <span className="absolute right-2 -top-3 font-data-mono-sm text-[12px] text-tertiary-container">+2.00σ ENTRY SHORT SPREAD</span>
              </div>
              <div className="absolute left-0 right-0 top-[26%] border-t border-secondary/50 pointer-events-none z-0">
                <span className="absolute right-24 -top-3 font-data-mono-sm text-[12px] text-secondary font-semibold">CALIBRATED RATCHET +1.80σ</span>
              </div>
              <div className="absolute left-0 right-0 top-[50%] border-t border-dashed border-primary/50 pointer-events-none z-0">
                <span className="absolute left-2 -top-3 font-data-mono-sm text-[12px] text-primary">0.00σ MEAN REVERSION TARGET</span>
              </div>
              <div className="absolute left-0 right-0 bottom-[20%] border-t border-dashed border-secondary-container/60 pointer-events-none z-0">
                <span className="absolute right-2 -top-3 font-data-mono-sm text-[12px] text-secondary">+2.00σ ENTRY LONG SPREAD</span>
              </div>
              <svg className="w-full h-full relative z-10" fill="none" preserveAspectRatio="none" viewBox="0 0 680 160">
                <defs>
                  <linearGradient id="spreadGlow" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="#aec6ff" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#aec6ff" stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                <path d={`${d.phase.path} L 680,160 L 0,160 Z`} fill="url(#spreadGlow)" />
                <path d={d.phase.path} stroke="#aec6ff" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" />
                <circle className="animate-pulse" cx={d.phase.last[0]} cy={d.phase.last[1]} fill="#45fda3" r="5" />
                <circle cx={d.phase.last[0]} cy={d.phase.last[1]} opacity="0.6" r="9" stroke="#45fda3" strokeWidth="1.5" />
              </svg>
              <div className="relative z-20 flex items-center justify-between px-space-xs font-data-mono-sm text-data-mono-sm text-outline">
                <div className="flex items-center gap-space-md">
                  <span className="text-on-surface">T-60s TICK BUFFER (100ms SAMPLING)</span>
                  <span>{d.phase.stdev}</span>
                  <span>{d.phase.halfLife}</span>
                </div>
                <div className="flex items-center gap-1 text-secondary bg-surface-container px-2 py-0.5 rounded">
                  <span>CURRENT Z-SCORE:</span>
                  <span className="font-bold text-on-surface">{d.phase.current}</span>
                  <span className="text-[12px] text-outline">(INSIDE BUFFER)</span>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-space-xs pt-space-xs">
              {d.tickers.map((t) => (
                <div key={t.label} className="p-space-sm rounded bg-surface-container-low flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="font-label-sm text-label-sm uppercase text-outline">{t.label}</span>
                    <span className="font-data-mono-sm text-data-mono-sm text-secondary font-bold">{t.price}</span>
                  </div>
                  <div className="flex items-center justify-between font-data-mono-sm text-data-mono-sm text-outline mt-1">
                    <span>Bid: <span className="text-on-surface">{t.bid}</span> x {t.bidSize}</span>
                    <span>Ask: <span className="text-on-surface">{t.ask}</span> x {t.askSize}</span>
                  </div>
                  <div className="w-full bg-surface-container-high h-1 rounded mt-1.5 overflow-hidden flex">
                    <div className="bg-secondary h-full" style={{ width: `${t.bidPct}%` }} />
                    <div className="bg-tertiary-container h-full" style={{ width: `${100 - t.bidPct}%` }} />
                  </div>
                </div>
              ))}
              <div className="p-space-sm rounded bg-surface-container-low flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="font-label-sm text-label-sm uppercase text-outline">Ratio &amp; Hardware OMS</span>
                  <span className="font-data-mono-sm text-data-mono-sm text-primary font-bold">{d.oms.ratio}</span>
                </div>
                <div className="flex items-center justify-between font-data-mono-sm text-data-mono-sm text-outline mt-1">
                  <span>ITCH Latency: <span className="text-secondary">{d.oms.itch}</span></span>
                  <span>DMA Sentry: <span className="text-secondary font-semibold">{d.oms.sentry}</span></span>
                </div>
                <div className="flex items-center gap-1 font-data-mono-sm text-[12px] text-secondary mt-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-secondary" />
                  <span>ATOMIC DUAL-LEG ROUTER READY</span>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-lg bg-surface-container p-space-md shadow-md space-y-space-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-space-sm">
                <Icon name="format_list_bulleted" className="text-outline text-[18px]" />
                <span className="font-headline-sm text-headline-sm font-semibold text-on-surface">Execution Registry &amp; Rule Stack</span>
              </div>
              <span className="font-label-sm text-label-sm text-outline">{d.registry.length} CONFIGURATIONS</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left font-body-sm text-body-sm">
                <thead className="bg-surface-container-low text-outline font-label-sm text-label-sm uppercase">
                  <tr>
                    <th className="py-space-sm px-space-sm">Rule ID</th>
                    <th className="py-space-sm px-space-sm">Strategy Pair</th>
                    <th className="py-space-sm px-space-sm">Status</th>
                    <th className="py-space-sm px-space-sm">Z-Score Trigger</th>
                    <th className="py-space-sm px-space-sm">Ratchet / TP</th>
                    <th className="py-space-sm px-space-sm text-right">Realized PnL</th>
                    <th className="py-space-sm px-space-sm text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="font-data-mono-sm text-data-mono-sm">
                  {d.registry.map((row) => {
                    const armedRow = row.status === 'ARMED';
                    return (
                      <tr key={row.id} className={cx('transition-colors', row.current ? 'bg-surface-container-high/60 hover:bg-surface-container-high' : 'hover:bg-surface-container-low', !armedRow && 'text-outline')}>
                        <td className={cx('py-space-sm px-space-sm', armedRow ? 'font-bold text-secondary flex items-center gap-1.5' : 'font-medium text-outline')}>
                          {armedRow && <span className="w-1.5 h-1.5 rounded-full bg-secondary" />} #{row.id}
                        </td>
                        <td className={cx('py-space-sm px-space-sm font-body-md text-body-md', armedRow ? 'font-semibold text-on-surface' : 'text-on-surface-variant')}>{row.pair}</td>
                        <td className="py-space-sm px-space-sm">
                          <span className={cx('px-1.5 py-0.5 rounded text-[12px] uppercase', STATUS_CHIP[row.status])}>{row.status}</span>
                        </td>
                        <td className={cx('py-space-sm px-space-sm', armedRow && 'text-primary')}>{row.z}</td>
                        <td className={cx('py-space-sm px-space-sm', row.current ? 'text-secondary font-bold' : armedRow && 'text-on-surface')}>{row.ratchet}</td>
                        <td className={cx('py-space-sm px-space-sm text-right', row.pnl.startsWith('+') ? (row.status === 'PAUSED' ? 'text-on-surface-variant' : 'text-secondary font-semibold') : 'text-outline')}>{row.pnl}</td>
                        <td className="py-space-sm px-space-sm text-right">
                          <button
                            type="button"
                            onClick={() =>
                              row.action === 'assignment'
                                ? navigate(`/auto-trade/${row.id}/settled`)
                                : dispatch(pushToast(row.action === 'play_arrow' ? `#${row.id} resumed` : `Opening #${row.id} rule settings`, 'up'))
                            }
                            className={cx('p-1 rounded hover:bg-surface-container hover:text-on-surface', armedRow ? 'text-primary' : 'text-outline')}
                          >
                            <Icon name={row.action} className="text-[16px]" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="xl:col-span-5 flex flex-col space-y-gutter">
          <div className="rounded-lg bg-surface-container p-space-md shadow-lg space-y-space-md">
            <div className="flex items-center justify-between pb-space-xs border-b border-surface-container-high">
              <div className="flex items-center gap-space-sm">
                <Icon name="account_tree" className="text-secondary text-[20px]" />
                <div>
                  <span className="font-headline-sm text-headline-sm font-bold text-on-surface block">6-Step Execution Pipeline</span>
                  <span className="font-data-mono-sm text-data-mono-sm text-outline">Calibration Pipeline for Rule #{d.id}</span>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded bg-primary-container/20 text-primary font-data-mono-sm text-data-mono-sm font-semibold uppercase">CALIBRATED V4</span>
            </div>
            <div className="space-y-space-sm relative">
              <div className="relative bg-surface-container-low p-space-sm rounded space-y-1">
                <StepHeader n="01" title="Universe & Pair Ingestion" badge="SYNCED & LIVE" />
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  Long Leg: <span className="font-semibold text-on-surface">AAPL.OQ</span> (NASDAQ L2 Book) vs Short Leg: <span className="font-semibold text-on-surface">QQQ.OQ</span> (NASDAQ ITCH). Both ticks synchronized via hardware PTP timestamping.
                </p>
              </div>
              <div className="relative bg-surface-container-low p-space-sm rounded space-y-1">
                <StepHeader n="02" title="Signal Triggers & Johansen Test" badge="SCANNING" badgeTone="primary" />
                <div className="font-data-mono-sm text-data-mono-sm text-outline space-y-0.5">
                  <div className="flex justify-between"><span>Johansen Trace Statistic p-value:</span><span className="text-secondary font-bold">{p.johansen}</span></div>
                  <div className="flex justify-between"><span>Kalman Rolling Window:</span><span className="text-on-surface">{p.kalman}</span></div>
                  <div className="flex justify-between"><span>Current Observation:</span><span className="text-primary font-semibold">{p.observation}</span></div>
                </div>
              </div>
              <div className="relative bg-surface-container-low p-space-sm rounded space-y-1">
                <StepHeader n="03" title="Position Sizing & Dollar Neutrality" badge="APPROVED" />
                <div className="flex items-center justify-between font-data-mono-sm text-data-mono-sm">
                  <span className="text-outline">Hedge Ratio β:</span>
                  <span className="text-on-surface font-semibold">{p.hedge}</span>
                  <span className="text-outline">Max Gross Cap:</span>
                  <span className="text-secondary font-bold">{p.cap}</span>
                </div>
                <div className="w-full bg-surface-container-high h-1.5 rounded-full flex overflow-hidden">
                  <div className="bg-primary h-full" style={{ width: '50%' }} title="Long AAPL $12,500" />
                  <div className="bg-secondary-container h-full" style={{ width: '50%' }} title="Short QQQ $12,500" />
                </div>
              </div>
              <div className="relative bg-surface-container-high p-space-sm rounded space-y-2 border-l-2 border-secondary shadow-md">
                <StepHeader n="04" title="Stop & Target (CALIBRATED)" badge="OPTIMIZED THRESHOLD" hot />
                <p className="font-body-sm text-body-sm text-on-surface">
                  Post-Mortem of <span className="font-data-mono-sm text-primary">#{d.parent}</span> {p.postMortem}
                </p>
                <div className="space-y-1.5 bg-surface-container-low p-space-xs rounded">
                  <div className="flex items-center justify-between font-data-mono-sm text-data-mono-sm">
                    <span className="text-outline">1. Primary Mean Reversion:</span>
                    <span className="text-primary font-bold">Z = 0.00σ Equilibrium</span>
                  </div>
                  <div className="flex items-center justify-between font-data-mono-sm text-data-mono-sm">
                    <span className="text-secondary font-semibold">2. Trailing Profit Ratchet:</span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-outline line-through">{r.ratchet.old}</span>
                      <span className="px-1.5 rounded bg-secondary-container/20 text-secondary font-bold">{r.ratchet.value} LOCK-IN</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between font-data-mono-sm text-data-mono-sm">
                    <span className="text-tertiary">3. Circuit Breaker / Stop:</span>
                    <span className="text-tertiary font-bold">-$750 Max Loss or Z &gt; 3.50σ</span>
                  </div>
                </div>
              </div>
              <div className="relative bg-surface-container-low p-space-sm rounded space-y-1">
                <StepHeader n="05" title="Execution & Routing Mode" badge="ARMED & HOT" />
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  Atomic Mid-Cross Sweep with direct DMA Colo routing. Benchmark SLA: <span className="font-data-mono-sm text-secondary font-semibold">{p.sla}</span> execution guarantee.
                </p>
              </div>
              <div className="relative bg-surface-container-low p-space-sm rounded space-y-1">
                <StepHeader n="06" title="Safety Guardrails & Kill-Switch" badge="MONITORING" badgeTone="primary" />
                <div className="grid grid-cols-2 gap-space-xs font-data-mono-sm text-[13px] text-outline">
                  {p.guards.map(([k, v, ok]) => (
                    <div key={k}>{k}<span className={ok ? 'text-secondary font-bold' : 'text-on-surface font-semibold'}>{v}</span></div>
                  ))}
                </div>
              </div>
            </div>
            <div className="p-space-sm rounded bg-surface-container-high/40 flex items-start gap-space-sm">
              <Icon name="verified" className="text-primary text-[18px] flex-shrink-0 mt-0.5" />
              <div className="text-body-sm font-body-sm text-outline leading-tight">
                <span className="text-on-surface font-semibold">Post-Mortem Calibration Approved:</span> {p.approval}
              </div>
            </div>
          </div>
          <div className="rounded-lg bg-surface-container p-space-sm shadow-sm space-y-space-xs">
            <div className="flex items-center justify-between">
              <span className="font-label-sm text-label-sm uppercase text-outline">OMS &amp; Feed Engine Telemetry</span>
              <span className="font-data-mono-sm text-data-mono-sm text-secondary flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-secondary" /> ALL SYSTEMS NOMINAL
              </span>
            </div>
            <div className="grid grid-cols-3 gap-space-xs font-data-mono-sm text-data-mono-sm">
              {d.telemetry.map(([k, v, tone]) => (
                <div key={k} className="bg-surface-container-low p-space-xs rounded text-center">
                  <span className="text-outline text-[12px] block">{k}</span>
                  <span className={cx('font-bold text-data-mono-md', tone === 'primary' ? 'text-primary' : 'text-secondary')}>{v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function RedeployedRulePage() {
  const { ruleId = 'AT-052' } = useParams();
  const query = useGetAutoTradeRuleQuery(ruleId);
  return <QueryState query={query}>{(d) => <RedeployedView d={d} />}</QueryState>;
}
