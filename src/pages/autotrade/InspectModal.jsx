import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import Icon from '../../components/common/Icon';
import Rich from '../../components/common/Rich';
import { pushToast } from '../../features/ui/uiSlice';
import { useToggleRuleMutation } from '../../services/api';
import { cx } from '../../utils/cx';

const ROW_TONE = {
  upBold: 'text-secondary font-bold',
  up: 'text-secondary',
  upMedium: 'text-secondary font-medium',
  default: 'text-on-surface',
  primary: 'text-primary',
};

/** Rule inspection overlay (designs: auto_trade_engine_*_at_051). Renders active or settled phase payloads. */
export default function InspectModal({ rule, m, phase, onClose }) {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [toggleRule, { isLoading }] = useToggleRuleMutation();
  const settled = phase === 'settled';
  const t = m.telemetry;

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const ACTIONS = {
    dismiss: { label: 'Dismiss', cls: 'px-space-md py-1 bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-md rounded transition-colors', run: onClose },
    archive: {
      label: 'Archive Rule',
      cls: 'px-space-md py-1 bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-md rounded transition-colors',
      run: () => { dispatch(pushToast(`#${rule.id} archived to rule vault`)); onClose(); },
    },
    backtest: { label: 'Run 5Y Spread Backtest (/lab)', icon: 'biotech', cls: 'px-space-md py-1 bg-surface-container-high hover:bg-surface-bright text-primary font-label-md text-label-md rounded flex items-center gap-1 transition-colors', run: () => navigate('/strategy-lab') },
    audit: { label: 'View Post-Trade Execution Audit (/portfolio)', icon: 'receipt_long', cls: 'px-space-md py-1 bg-surface-container-high hover:bg-surface-bright text-on-surface font-label-md text-label-md rounded flex items-center gap-1 transition-colors', run: () => navigate('/portfolio/settled') },
    postmortem: { label: 'Run Post-Mortem Lab Backtest (/lab)', icon: 'biotech', cls: 'px-space-md py-1 bg-surface-container-high hover:bg-surface-bright text-primary font-label-md text-label-md rounded flex items-center gap-1 transition-colors', run: () => navigate(`/strategy-lab/post-mortem/${rule.id}`) },
    deploy: {
      label: 'Save & Deploy Spread Rule', icon: 'check', primary: true,
      run: async () => {
        await toggleRule({ id: rule.id, state: 'deployed' });
        dispatch(pushToast(`#${rule.id} saved & deployed to Paper OMS`, 'up'));
        onClose();
      },
    },
    redeploy: { label: 'Clone / Re-Deploy Rule', icon: 'replay', primary: true, run: () => navigate('/auto-trade/AT-052') },
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-space-md bg-surface-container-lowest/80 backdrop-blur-md" onClick={onClose}>
      <div className="w-full max-w-5xl bg-surface-container-low border border-outline-variant/50 rounded-xl shadow-md overflow-hidden flex flex-col max-h-[92vh]" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="px-space-md py-space-sm bg-surface-container-lowest border-b border-outline-variant/30 flex items-center justify-between">
          <div className="flex items-center gap-space-sm">
            <div className="p-1.5 rounded bg-primary-container/20 text-primary flex items-center justify-center">
              <Icon name="account_tree" className="text-[20px]" />
            </div>
            <div className="flex flex-col leading-tight">
              <div className="flex items-center gap-space-xs">
                <span className="font-headline-sm text-headline-sm font-bold text-on-surface">Algorithmic Rule Inspection &amp; Telemetry</span>
                <span className="font-data-mono-sm text-data-mono-sm text-primary px-1.5 py-0.5 rounded bg-surface-container">#{rule.id}</span>
                <span className="px-1.5 py-0.5 rounded font-data-mono-sm text-data-mono-sm bg-secondary-container/20 text-secondary font-semibold">{rule.tag}</span>
              </div>
              <span className="font-body-sm text-body-sm text-outline">{rule.title}</span>
            </div>
          </div>
          <div className="flex items-center gap-space-xs">
            <div className={cx('flex items-center gap-1 font-data-mono-sm text-data-mono-sm bg-surface-container px-2 py-1 rounded', m.status.live ? 'text-secondary' : 'text-outline border border-outline-variant/30')}>
              <span className={cx('w-2 h-2 rounded-full', m.status.live ? 'bg-secondary animate-pulse' : 'bg-outline')} />
              <span>{m.status.label}</span>
            </div>
            <button type="button" onClick={onClose} className="p-1 text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high rounded transition-colors">
              <Icon name="close" className="text-[20px]" />
            </button>
          </div>
        </div>

        <div className="p-space-md overflow-y-auto flex flex-col gap-space-md">
          {m.summary && (
            <div className="w-full bg-surface-container p-space-md rounded-lg border border-outline-variant/50 flex flex-col gap-space-xs">
              <div className="flex items-center justify-between flex-wrap gap-space-xs">
                <div className="flex items-center gap-space-xs">
                  <Icon name="verified" className="text-secondary text-[20px]" />
                  <span className="font-headline-sm text-headline-sm font-bold text-on-surface">{m.summary.title}</span>
                </div>
                <span className="px-2 py-0.5 rounded font-data-mono-sm text-data-mono-sm bg-secondary-container/20 text-secondary font-bold">{m.summary.pnl}</span>
              </div>
              <div className="flex flex-wrap items-center gap-space-md text-outline font-data-mono-sm text-data-mono-sm pt-1 border-t border-outline-variant/30">
                {m.summary.facts.map((f, i) => (
                  <span key={i} className="contents">
                    {i > 0 && <span>·</span>}
                    <span><Rich value={f} /></span>
                  </span>
                ))}
              </div>
            </div>
          )}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-md">
            <div className="lg:col-span-8 flex flex-col gap-space-xs">
              <div className="flex items-center justify-between">
                <span className="font-label-sm text-label-sm text-outline uppercase tracking-wider font-semibold">6-Step Deterministic Pipeline Architecture</span>
                <span className={cx('font-data-mono-sm text-data-mono-sm', m.pipelineNote[1] === 'up' ? 'text-secondary' : 'text-outline')}>{m.pipelineNote[0]}</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-space-xs">
                {m.steps.map((s) => (
                  <div key={s.label} className={cx('bg-surface-container p-space-sm rounded-lg border', s.fired ? 'border-secondary/40 ring-1 ring-secondary/30' : 'border-outline-variant/30', s.done && 'opacity-75')}>
                    <div className="flex items-center justify-between mb-1">
                      <span className={cx('font-data-mono-sm text-data-mono-sm font-bold', s.done ? 'text-outline' : s.guard ? 'text-secondary' : 'text-primary')}>{s.label}</span>
                      <Icon name={s.done ? 'check' : s.guard ? 'shield' : 'verified'} className={cx('text-[16px]', s.done ? 'text-outline' : 'text-secondary')} />
                    </div>
                    <div className="font-headline-sm text-body-md text-on-surface font-semibold">{s.title}</div>
                    <p className={cx('font-data-mono-sm text-data-mono-sm mt-1', s.fired ? 'text-on-surface-variant' : 'text-outline')}><Rich value={s.text} /></p>
                  </div>
                ))}
              </div>
            </div>
            <div className="lg:col-span-4 flex flex-col gap-space-xs">
              <span className="font-label-sm text-label-sm text-outline uppercase tracking-wider font-semibold">{t.title}</span>
              <div className="bg-surface-container p-space-sm rounded-lg flex flex-col gap-space-sm border border-outline-variant/30">
                <div className="flex items-center justify-between">
                  <span className="font-body-sm text-body-sm text-on-surface font-medium">{t.label}</span>
                  <span className="font-data-mono-md text-data-mono-md text-secondary font-bold">{t.value}</span>
                </div>
                <div className="relative w-full h-8 bg-surface-container-lowest rounded flex items-center px-2">
                  <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-outline-variant" />
                  <div className="absolute left-[15%] top-1 bottom-1 w-0.5 bg-error/70" title="Lower Trigger -2.0σ" />
                  <div className="absolute right-[15%] top-1 bottom-1 w-0.5 bg-error/70" title="Upper Trigger +2.0σ" />
                  <div className="absolute -translate-x-1/2 flex flex-col items-center" style={{ left: `${t.markerPct}%` }}>
                    <div className={cx('w-3 h-3 rounded-full ring-2', t.live ? 'bg-secondary ring-primary' : 'bg-outline ring-surface-container-high')} />
                    <span className={cx('text-[12px] font-data-mono-sm mt-0.5 font-bold', t.live ? 'text-secondary' : 'text-outline')}>{t.marker}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between font-data-mono-sm text-data-mono-sm text-outline px-1">
                  <span>-2.0σ Entry</span>
                  <span className="text-primary">0.0σ Mean Target</span>
                  <span>+2.0σ Entry</span>
                </div>
                <div className="bg-surface-container-lowest p-space-sm rounded space-y-1 font-data-mono-sm text-data-mono-sm">
                  {t.rows.map(([k, v, tone]) => (
                    <div key={k} className="flex justify-between text-outline">
                      <span>{k}</span>
                      <span className={ROW_TONE[tone]}>{v}</span>
                    </div>
                  ))}
                </div>
                {t.note && <div className="p-1.5 rounded bg-surface-container-lowest text-[13px] font-data-mono-sm text-outline text-center border border-outline-variant/30">{t.note}</div>}
              </div>
            </div>
          </div>
        </div>

        <div className="px-space-md py-space-sm bg-surface-container-lowest border-t border-outline-variant/30 flex flex-wrap items-center justify-between gap-space-sm">
          <div className="flex items-center gap-space-xs font-data-mono-sm text-data-mono-sm text-outline">
            <span className={cx('w-2 h-2 rounded-full', settled ? 'bg-outline' : 'bg-secondary')} />
            <span>{m.footer}</span>
          </div>
          <div className="flex items-center gap-space-xs flex-wrap">
            {m.actions.map((key) => {
              const a = ACTIONS[key];
              return (
                <button
                  key={key}
                  type="button"
                  disabled={a.primary && isLoading}
                  onClick={a.run}
                  className={a.primary ? 'px-space-md py-1 bg-primary text-on-primary hover:bg-primary-fixed-dim font-headline-sm text-headline-sm rounded flex items-center gap-1 shadow-md transition-colors disabled:opacity-60' : a.cls}
                >
                  {a.icon && <Icon name={a.icon} className={a.primary ? 'text-[18px]' : 'text-[16px]'} />}
                  <span>{a.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
