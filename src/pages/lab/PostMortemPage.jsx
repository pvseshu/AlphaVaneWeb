import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import Icon from '../../components/common/Icon';
import QueryState from '../../components/common/QueryState';
import { useGetPostMortemQuery, useRunBacktestMutation, useToggleRuleMutation } from '../../services/api';
import { pushToast } from '../../features/ui/uiSlice';
import { TEXT } from '../../utils/tones';
import { cx } from '../../utils/cx';

const BADGE = {
  live: 'bg-secondary-container/20 text-secondary font-bold',
  hypo: 'bg-primary-container/20 text-primary',
  drift: 'bg-surface-container text-on-surface-variant',
};
const SIDE = {
  z: 'font-data-mono-md text-data-mono-md text-on-surface',
  delta: 'font-data-mono-sm text-data-mono-sm text-secondary font-medium',
  zMuted: 'font-data-mono-md text-data-mono-md text-on-surface-variant',
};
const CELL = {
  upBold: 'font-bold text-secondary',
  defaultBold: 'font-bold text-on-surface',
  default: 'text-on-surface',
  primary: 'text-primary',
  neutral: 'text-outline',
  tertiary: 'text-tertiary',
};
const PCT_TONE = { up: 'text-secondary', primary: 'text-primary', default: 'text-on-surface-variant' };

function Panel({ icon, title, right, rightTone = 'text-outline', children, className }) {
  return (
    <div className={cx('bg-surface-container-low rounded p-space-md shadow-sm', className)}>
      <div className="flex items-center justify-between pb-space-xs">
        <span className="font-headline-sm text-headline-sm text-on-surface flex items-center gap-space-xs">
          <Icon name={icon} className="text-primary text-[18px]" /> {title}
        </span>
        <span className={cx('font-data-mono-sm text-data-mono-sm', rightTone)}>{right}</span>
      </div>
      {children}
    </div>
  );
}

function PostMortemView({ d }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [rerun, { isLoading: rerunning }] = useRunBacktestMutation();
  const [applyRule, { isLoading: applying }] = useToggleRuleMutation();
  const [latency, setLatency] = useState(3.2);
  // Piecewise-linear interpolation across the replayed latency scenarios (extrapolates past the last point).
  const pts = d.latency.scenarios.map((s) => [s.ms, parseFloat(s.pnl.replace(/[^0-9.-]/g, ''))]);
  const seg = pts.findIndex(([ms], i) => i > 0 && latency <= ms);
  const [[x0, y0], [x1, y1]] = seg === -1 ? pts.slice(-2) : [pts[seg - 1], pts[seg]];
  const estPnl = y0 + ((y1 - y0) * (latency - x0)) / (x1 - x0);
  const nearest = d.latency.scenarios.reduce((a, b) => (Math.abs(b.ms - latency) < Math.abs(a.ms - latency) ? b : a));
  const z = d.zscore;

  return (
    <div className="flex flex-col w-full gap-space-sm">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-space-sm bg-surface-container-low px-space-md py-space-sm rounded">
        <div className="flex flex-wrap items-center gap-space-xs font-label-md text-label-md">
          <Link to="/" className="text-outline hover:text-on-surface">Workspaces</Link>
          <span className="text-outline-variant">/</span>
          <Link to="/strategy-lab" className="text-outline hover:text-on-surface">Strategy Lab</Link>
          <span className="text-outline-variant">/</span>
          <span className="text-outline">Post-Mortem Audit</span>
          <span className="text-outline-variant">/</span>
          <span className="text-primary font-semibold">{d.title}</span>
          <span className="ml-space-xs px-space-sm py-0.5 rounded bg-surface-container font-data-mono-sm text-data-mono-sm uppercase text-secondary tracking-wider">{d.status}</span>
        </div>
        <div className="flex flex-wrap items-center gap-space-xs">
          <button
            type="button"
            disabled={rerunning}
            onClick={async () => {
              await rerun({ rule: d.ruleId, mode: 'post-mortem' });
              dispatch(pushToast(`${d.ruleId} replay re-simulated · efficacy ${d.efficacy.value}%`, 'up'));
            }}
            className="px-space-md py-1 bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-md rounded flex items-center gap-space-xs transition-colors shadow-sm disabled:opacity-60"
          >
            <Icon name="refresh" className={cx('text-[16px]', rerunning && 'animate-spin')} />
            <span>Re-run Simulation</span>
          </button>
          <button type="button" onClick={() => dispatch(pushToast(`Post-mortem report for ${d.ruleId} exported (PDF + CSV)`))} className="px-space-md py-1 bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-md rounded flex items-center gap-space-xs transition-colors shadow-sm">
            <Icon name="download" className="text-[16px]" />
            <span>Export Report (PDF/CSV)</span>
          </button>
          <button type="button" onClick={() => navigate('/auto-trade/AT-052')} className="px-space-md py-1 bg-primary-container hover:bg-primary-container/90 text-on-primary-container font-label-md text-label-md font-medium rounded flex items-center gap-space-xs transition-colors shadow-sm">
            <Icon name="rocket_launch" className="text-[16px]" />
            <span>Deploy Calibrated to /autotrade</span>
          </button>
          <button type="button" onClick={() => navigate('/portfolio/settled')} className="px-space-md py-1 bg-surface-container hover:bg-surface-container-high text-on-surface-variant font-label-md text-label-md rounded flex items-center gap-space-xs transition-colors">
            <Icon name="account_balance_wallet" className="text-[16px]" />
            <span>Ledger (/portfolio)</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-gutter">
        {d.outcomes.map((o) => (
          <div key={o.label} className="bg-surface-container-low rounded p-space-md flex flex-col justify-between shadow-sm relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="font-label-sm text-label-sm uppercase text-outline">{o.label}</span>
              <span className={cx('px-1.5 py-0.5 rounded font-data-mono-sm text-data-mono-sm', BADGE[o.badgeCls])}>{o.badge}</span>
            </div>
            <div className="mt-space-sm flex items-baseline justify-between">
              <div>
                <span className={cx('font-data-mono-lg text-data-mono-lg font-bold', TEXT[o.tone])}>{o.value}</span>
                <span className={cx('font-data-mono-sm text-data-mono-sm ml-1', PCT_TONE[o.tone])}>{o.pct}</span>
              </div>
              <span className={SIDE[o.sideCls]}>{o.side}</span>
            </div>
            <div className="mt-space-xs pt-space-xs flex items-center justify-between font-data-mono-sm text-data-mono-sm text-outline">
              <span>{o.foot[0]}</span>
              <span className={o.footTone === 'tertiary' ? 'text-tertiary' : o.footTone === 'default' ? 'text-on-surface' : undefined}>{o.foot[1]}</span>
            </div>
          </div>
        ))}
        <div className="bg-surface-container-low rounded p-space-md flex flex-col justify-between shadow-sm">
          <div className="flex items-center justify-between">
            <span className="font-label-sm text-label-sm uppercase text-outline">Execution Efficacy Score</span>
            <Icon name="verified" className="text-secondary text-[18px]" />
          </div>
          <div className="mt-space-sm flex items-baseline justify-between">
            <span className="font-data-mono-lg text-data-mono-lg font-bold text-secondary">{d.efficacy.value}%</span>
            <span className="font-label-sm text-label-sm text-secondary font-semibold uppercase">{d.efficacy.label}</span>
          </div>
          <div className="w-full bg-surface-container-high h-1.5 rounded-full overflow-hidden mt-space-xs">
            <div className="bg-secondary h-full" style={{ width: `${d.efficacy.value}%` }} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter">
        <div className="lg:col-span-4 flex flex-col gap-gutter">
          <Panel icon="tune" title="Spread Specification" right={d.spec.version}>
            <div className="space-y-space-xs font-body-sm text-body-sm mt-space-xs">
              {d.spec.rows.map(([k, v, tone]) => (
                <div key={k} className="flex items-center justify-between bg-surface-container px-space-sm py-1 rounded">
                  <span className="text-outline">{k}</span>
                  <span className={cx('font-data-mono-sm text-data-mono-sm', tone === 'default' ? 'text-on-surface font-medium' : TEXT[tone])}>{v}</span>
                </div>
              ))}
            </div>
          </Panel>
          <Panel icon="speed" title="Execution Latency Stress" right={d.latency.decay}>
            <div className="mt-space-sm space-y-space-sm font-data-mono-sm text-data-mono-sm">
              {d.latency.scenarios.map((s) => {
                const active = s === nearest;
                return (
                  <div key={s.label} className={cx('flex items-center justify-between p-space-xs rounded', active ? 'bg-surface-container-high border-l-2 border-primary' : 'bg-surface-container')}>
                    <span className={active ? 'text-primary font-bold' : 'text-outline'}>{s.label}</span>
                    <span className={cx(s.warn ? 'text-tertiary' : s.ms <= 3.2 ? 'text-secondary' : 'text-on-surface', active && 'font-bold')}>{s.pnl}</span>
                    <span className={active ? 'text-primary' : s.warn ? 'text-tertiary' : 'text-outline'}>{s.slip}</span>
                  </div>
                );
              })}
            </div>
            <div className="mt-space-md">
              <label className="font-label-sm text-label-sm text-outline uppercase block mb-1">Simulate Millisecond Sweep Latency</label>
              <input className="w-full h-1 bg-surface-container-high rounded appearance-none cursor-pointer accent-primary" max="100" min="0" step="0.1" type="range" value={latency} onChange={(e) => setLatency(+e.target.value)} />
              <div className="flex justify-between font-data-mono-sm text-data-mono-sm text-outline mt-1">
                <span>0ms</span>
                <span className="text-primary">Selected: {latency.toFixed(1)}ms · est. +${estPnl.toFixed(2)}</span>
                <span>100ms</span>
              </div>
            </div>
          </Panel>
          <Panel icon="casino" title="Monte Carlo Divergence" right={d.monteCarlo.paths}>
            <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">{d.monteCarlo.text}</p>
            <div className="grid grid-cols-2 gap-space-xs mt-space-sm font-data-mono-sm text-data-mono-sm">
              {d.monteCarlo.cells.map(([k, v, tone]) => (
                <div key={k} className="bg-surface-container p-space-xs rounded">
                  <span className="text-outline block text-[12px]">{k}</span>
                  <span className={cx('font-bold', TEXT[tone])}>{v}</span>
                </div>
              ))}
            </div>
          </Panel>
          <Panel icon="hub" title="Fill Skew & Routing" right={d.routing.mode} rightTone="text-secondary">
            <div className="space-y-space-xs font-data-mono-sm text-data-mono-sm mt-space-xs">
              {d.routing.rows.map(([k, v, tone]) => (
                <div key={k} className="flex justify-between items-center text-outline">
                  <span>{k}</span>
                  <span className={tone === 'up' ? 'text-secondary font-semibold' : 'text-on-surface'}>{v}</span>
                </div>
              ))}
            </div>
          </Panel>
        </div>

        <div className="lg:col-span-8 flex flex-col gap-gutter">
          <div className="bg-surface-container-low rounded p-space-md shadow-sm flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-space-sm pb-space-sm">
              <div>
                <h2 className="font-headline-sm text-headline-sm text-on-surface flex items-center gap-space-xs">
                  <span>Normalized Spread Z-Score &amp; Counterfactual Trajectory</span>
                  <span className="px-1.5 py-0.5 rounded bg-surface-container text-primary font-data-mono-sm text-data-mono-sm">60-MIN TICK REPLAY</span>
                </h2>
                <p className="font-body-sm text-body-sm text-on-surface-variant">{z.subtitle}</p>
              </div>
              <div className="flex items-center gap-space-xs font-label-sm text-label-sm">
                <span className="flex items-center gap-1 text-on-surface-variant"><span className="w-2.5 h-0.5 bg-primary" /> Spread Realized</span>
                <span className="flex items-center gap-1 text-outline"><span className="w-2.5 h-0.5 bg-secondary" /> Counterfactual Path</span>
                <span className="flex items-center gap-1 text-outline"><span className="w-2 h-2 rounded-full bg-tertiary" /> +2.0σ Threshold</span>
              </div>
            </div>
            <div className="w-full h-72 bg-surface-container-lowest rounded relative overflow-hidden flex items-center justify-center p-2">
              <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 800 240">
                <line stroke="#212b38" strokeDasharray="2 2" strokeWidth="1" x1="0" x2="800" y1="30" y2="30" />
                <line stroke="#212b38" strokeWidth="1" x1="0" x2="800" y1="70" y2="70" />
                <line stroke="#424753" strokeDasharray="4 4" strokeWidth="1" x1="0" x2="800" y1="120" y2="120" />
                <line stroke="#212b38" strokeWidth="1" x1="0" x2="800" y1="170" y2="170" />
                <line stroke="#212b38" strokeDasharray="2 2" strokeWidth="1" x1="0" x2="800" y1="210" y2="210" />
                <text fill="#ffb4ab" fontFamily="JetBrains Mono" fontSize="10" x="10" y="34">+2.5σ (Extreme)</text>
                <text fill="#aec6ff" fontFamily="JetBrains Mono" fontSize="10" x="10" y="74">+2.0σ (Entry Trigger)</text>
                <text fill="#8c909f" fontFamily="JetBrains Mono" fontSize="10" x="10" y="124">0.0σ (Mean Equilibrium)</text>
                <text fill="#aec6ff" fontFamily="JetBrains Mono" fontSize="10" x="10" y="174">-2.0σ (Lower Bound)</text>
                <polygon fill="#ff5261" fillOpacity="0.05" points="0,30 800,30 800,70 0,70" />
                <polygon fill="#4e8eff" fillOpacity="0.08" points="350,100 480,100 480,130 350,130" />
                <path d={z.realized} fill="none" stroke="#aec6ff" strokeWidth="2.5" />
                <circle cx={z.exit.x} cy={z.exit.y} fill="#45fda3" r="5" />
                <circle cx={z.exit.x} cy={z.exit.y} fill="none" r="8" stroke="#45fda3" strokeDasharray="2 2" strokeWidth="1.5" />
                <circle cx={z.entry.x} cy={z.entry.y} fill="#ffb4ab" r="4" />
                <path d={z.counterfactual} fill="none" stroke="#45fda3" strokeDasharray="4 4" strokeWidth="2" />
                <circle cx={z.reversion.x} cy={z.reversion.y} fill="#45fda3" r="4.5" />
                <text fill="#d9e3f5" fontFamily="JetBrains Mono" fontSize="10" fontWeight="bold" x={z.entry.lx} y={z.entry.ly}>{z.entry.label}</text>
                <text fill="#45fda3" fontFamily="JetBrains Mono" fontSize="10" fontWeight="bold" x={z.exit.lx} y={z.exit.ly}>{z.exit.label}</text>
                <text fill="#aec6ff" fontFamily="JetBrains Mono" fontSize="10" x={z.reversion.lx} y={z.reversion.ly}>{z.reversion.label}</text>
              </svg>
              <div className="absolute bottom-2 right-2 bg-surface-container/90 px-space-sm py-1 rounded font-data-mono-sm text-data-mono-sm text-outline flex items-center gap-space-sm">
                <span>{z.cursor[0]}</span>
                <span className="text-secondary">{z.cursor[1]}</span>
                <span className="text-primary">{z.cursor[2]}</span>
              </div>
            </div>
            <div className="flex items-center justify-between pt-space-xs font-data-mono-sm text-data-mono-sm text-outline">
              {z.timeline.map((t) => <span key={t}>{t}</span>)}
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter">
            <Panel icon="bar_chart" title="Tick-Level Liquidity Sweep" right={d.liquidity.time} className="flex flex-col justify-between">
              <p className="font-body-sm text-body-sm text-on-surface-variant">Cross-book depth consumption at moment of emergency lock-in fill:</p>
              <div className="space-y-space-xs font-data-mono-sm text-data-mono-sm mt-space-xs">
                {d.liquidity.legs.map((l) => (
                  <div key={l.label}>
                    <div className="flex justify-between text-outline text-[13px] mb-0.5">
                      <span className="text-on-surface">{l.label}</span>
                      <span className="text-secondary">{l.fill}</span>
                    </div>
                    <div className="w-full bg-surface-container h-2 rounded-full overflow-hidden flex">
                      <div className="bg-secondary h-full" style={{ width: `${l.a}%` }} />
                      <div className={cx('h-full', l.bCls)} style={{ width: `${l.b}%` }} />
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-space-sm p-space-xs rounded bg-surface-container font-data-mono-sm text-data-mono-sm flex items-center justify-between text-outline">
                <span>Market Impact Coefficient:</span>
                <span className="text-secondary font-semibold">{d.liquidity.impact}</span>
              </div>
            </Panel>
            <Panel icon="analytics" title="Signal Convergence" right="KALMAN UPDATE" rightTone="text-primary" className="flex flex-col justify-between">
              <div className="grid grid-cols-2 gap-space-xs font-data-mono-sm text-data-mono-sm">
                {d.convergence.cells.map(([k, v, tone]) => (
                  <div key={k} className="bg-surface-container p-space-xs rounded">
                    <span className="text-outline text-[12px] block">{k}</span>
                    <span className={cx('font-bold', TEXT[tone])}>{v}</span>
                  </div>
                ))}
              </div>
              <div className="mt-space-xs font-body-sm text-body-sm text-outline">
                <span>{d.convergence.note}</span>
              </div>
            </Panel>
          </div>
          <Panel icon="table_chart" title="Multi-Regime Backtest vs. Realized Outturn" right="5-YR BASELINE (2021-2026)">
            <div className="overflow-x-auto mt-space-xs">
              <table className="w-full text-left font-data-mono-sm text-data-mono-sm">
                <thead>
                  <tr className="bg-surface-container text-outline uppercase font-label-sm text-label-sm">
                    <th className="py-1 px-space-sm">Performance Metric</th>
                    <th className="py-1 px-space-sm text-right text-secondary">{d.regimes.columns[0]}</th>
                    <th className="py-1 px-space-sm text-right">{d.regimes.columns[1]}</th>
                    <th className="py-1 px-space-sm text-right text-primary">{d.regimes.columns[2]}</th>
                    <th className="py-1 px-space-sm text-right text-tertiary">{d.regimes.columns[3]}</th>
                  </tr>
                </thead>
                <tbody>
                  {d.regimes.rows.map(([label, ...cells], i) => (
                    <tr key={label} className={cx('hover:bg-surface-container-high/40 transition-colors', i % 2 === 1 && 'bg-surface-container/20')}>
                      <td className="py-1.5 px-space-sm font-label-md text-label-md text-on-surface">{label}</td>
                      {cells.map(([v, tone], j) => <td key={j} className={cx('py-1.5 px-space-sm text-right', CELL[tone])}>{v}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      </div>

      <div className="bg-surface-container-low rounded p-space-md shadow-sm flex flex-col md:flex-row items-center justify-between gap-space-md">
        <div className="flex items-start gap-space-sm">
          <div className="p-2 rounded bg-primary-container/20 text-primary mt-0.5">
            <Icon name="psychology" className="text-[20px]" />
          </div>
          <div>
            <div className="flex items-center gap-space-xs">
              <span className="font-headline-sm text-headline-sm text-on-surface">Quant Recommendation Engine</span>
              <span className="px-1.5 py-0.5 rounded bg-secondary-container/20 text-secondary font-data-mono-sm text-data-mono-sm font-bold">APPROVED CALIBRATION</span>
            </div>
            <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5 max-w-3xl">
              Post-Mortem Finding: Emergency unwind at <span className="font-data-mono-sm text-data-mono-sm text-on-surface font-semibold">{d.recommendation.z}</span> captured{' '}
              <span className="text-secondary font-semibold">{d.recommendation.capture}</span> of maximum theoretical reversion gain while avoiding residual market-wide beta shock before settlement. Recommended adjustment: Tighten trailing ratchet lock-in from{' '}
              <span className="text-primary font-semibold">{d.recommendation.from}</span> to <span className="text-secondary font-semibold">{d.recommendation.to}</span> to systematize mid-flight de-risking under high-volatility regimes.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-space-xs shrink-0">
          <button type="button" onClick={() => navigate('/grid-stress')} className="px-space-md py-1.5 bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-md rounded flex items-center gap-space-xs transition-colors">
            <Icon name="receipt_long" className="text-[16px]" />
            <span>Inspect Raw Ticks</span>
          </button>
          <button
            type="button"
            disabled={applying}
            onClick={async () => {
              await applyRule({ id: d.ruleId, ratchet: d.recommendation.to });
              dispatch(pushToast(`Thresholds applied to #${d.ruleId}: ratchet ${d.recommendation.from} → ${d.recommendation.to}`, 'up'));
            }}
            className="px-space-md py-1.5 bg-secondary-container hover:bg-secondary text-on-secondary-container font-label-md text-label-md font-semibold rounded flex items-center gap-space-xs transition-colors shadow-sm disabled:opacity-60"
          >
            <Icon name="check_circle" className="text-[16px]" />
            <span>Apply Thresholds to #{d.ruleId}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default function PostMortemPage() {
  const { ruleId = 'AT-051' } = useParams();
  const query = useGetPostMortemQuery(ruleId);
  return <QueryState query={query}>{(d) => <PostMortemView d={d} />}</QueryState>;
}
