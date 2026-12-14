import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import Icon from '../../components/common/Icon';
import QueryState from '../../components/common/QueryState';
import { useGetSystemQuery } from '../../services/api';
import { openKillSwitchDialog, pushToast, selectUi } from '../../features/ui/uiSlice';
import { TEXT } from '../../utils/tones';
import { cx } from '../../utils/cx';

function SystemView({ d }) {
  const dispatch = useDispatch();
  const { killSwitchEngaged } = useSelector(selectUi);
  const [fatFinger, setFatFinger] = useState(true);
  const [sweeping, setSweeping] = useState(false);
  const [venues, setVenues] = useState(d.audit.venues);
  const r = d.risk;
  const h = d.hardware;

  const sweep = () => {
    setSweeping(true);
    setTimeout(() => {
      setVenues((vs) => vs.map(([n, ms, l]) => [n, `${(parseFloat(ms) * (0.92 + Math.random() * 0.16)).toFixed(2)}ms`, l]));
      setSweeping(false);
      dispatch(pushToast('Exchange interconnect ping sweep complete', 'up'));
    }, 700);
  };

  return (
    <div className="flex flex-col w-full space-y-space-md">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-space-xs items-stretch">
        {d.status.map((s) => (
          <div key={s.label} className="bg-surface-container-low rounded-lg p-space-sm flex items-center gap-space-sm shadow-sm">
            <span className={cx('p-2 rounded', s.tone === 'up' ? 'bg-secondary-container/15 text-secondary' : s.tone === 'primary' ? 'bg-primary/15 text-primary' : 'bg-surface-container-high text-on-surface')}><Icon name={s.icon} className="text-[22px]" /></span>
            <div className="min-w-0">
              <span className="font-label-sm text-label-sm text-outline uppercase block">{s.label}</span>
              <div className="flex items-baseline gap-space-xs">
                <span className="font-data-mono-md text-data-mono-md font-bold text-on-surface">{s.value}</span>
                {s.unit && <span className="font-data-mono-sm text-data-mono-sm text-outline">{s.unit}</span>}
                {s.badge && <span className={cx('font-data-mono-sm text-data-mono-sm', s.badgeTone === 'primary' ? 'text-primary' : 'text-secondary')}>{s.badge}</span>}
              </div>
              <span className={cx('font-data-mono-sm text-data-mono-sm truncate block', s.subTone === 'up' ? 'text-secondary' : 'text-on-surface-variant')}>{s.sub}</span>
            </div>
          </div>
        ))}
        <button type="button" onClick={() => dispatch(openKillSwitchDialog())} className={cx('rounded-lg font-headline-sm text-headline-sm font-bold flex items-center justify-center gap-space-xs transition-colors shadow-sm', killSwitchEngaged ? 'bg-tertiary-container text-white animate-pulse' : 'bg-error-container hover:bg-tertiary-container text-on-error')}>
          <Icon name="gpp_maybe" className="text-[20px]" /> {killSwitchEngaged ? 'OMS HALTED — RELEASE' : 'ARM OMS KILL-SWITCH'}
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-space-sm">
        <section className="bg-surface-container-low rounded-lg p-space-md shadow-sm flex flex-col gap-space-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-space-xs"><Icon name="account_tree" className="text-[18px] text-primary" /><span className="font-headline-sm text-headline-sm text-on-surface font-semibold">Brokerage &amp; Execution Gateways</span></div>
            <span className="font-data-mono-sm text-data-mono-sm text-secondary">{d.gateways.length} SOCKETS ACTIVE</span>
          </div>
          {d.gateways.map((g) => (
            <div key={g.name} className="bg-surface-container rounded p-space-sm space-y-space-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-space-xs">
                  <span className={cx('w-2 h-2 rounded-full', g.dot === 'primary' ? 'bg-primary' : 'bg-secondary')} />
                  <span className="font-headline-sm text-headline-sm text-on-surface font-semibold">{g.name}</span>
                  <span className={cx('px-1.5 rounded font-data-mono-sm text-data-mono-sm', g.tagTone === 'primary' ? 'bg-primary/15 text-primary' : 'bg-surface-container-high text-outline')}>{g.tag}</span>
                </div>
                <span className={cx('font-data-mono-sm text-data-mono-sm', g.pingTone === 'muted' ? 'text-on-surface-variant' : 'text-secondary')}>{g.ping}</span>
              </div>
              <div className="grid grid-cols-3 gap-space-xs font-data-mono-sm text-data-mono-sm text-on-surface-variant">
                {g.rows.map(([k, v, tone]) => <span key={k}>{k} <span className={cx('font-semibold', tone ? TEXT[tone] : 'text-on-surface')}>{v}</span></span>)}
              </div>
              {g.footer && (
                <div className="flex items-center justify-between bg-surface-container-lowest rounded px-space-sm py-1 font-data-mono-sm text-data-mono-sm text-outline">
                  <span>{g.footer.label} <span className="text-on-surface">{g.footer.value}</span></span>
                  <span className="flex items-center gap-space-xs">
                    <button type="button" onClick={() => dispatch(pushToast(`${g.name}: ${g.footer.action} complete`, 'up'))} className={cx('flex items-center gap-1 text-on-surface', g.footer.icon ? 'px-space-sm py-0.5 rounded bg-surface-container-high' : 'underline')}>
                      {g.footer.icon && <Icon name={g.footer.icon} className="text-[14px]" />}{g.footer.action}
                    </button>
                    {g.footer.chip && <span className="px-1.5 rounded bg-surface-container-high text-primary">{g.footer.chip}</span>}
                  </span>
                </div>
              )}
            </div>
          ))}
          <div className="flex items-center justify-between bg-surface-container-lowest rounded p-space-sm font-data-mono-sm text-data-mono-sm">
            <span className="flex items-center gap-1 text-on-surface font-label-md text-label-md"><Icon name="verified_user" className="text-[16px] text-outline" />{d.egress.label}</span>
            <span className="text-on-surface">{d.egress.value}</span>
            <span className="px-1.5 py-0.5 rounded bg-secondary-container/20 text-secondary font-bold">{d.egress.chip}</span>
          </div>
        </section>

        <section className="bg-surface-container-low rounded-lg p-space-md shadow-sm flex flex-col gap-space-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-space-xs"><Icon name="shield" className="text-[18px] text-secondary" /><span className="font-headline-sm text-headline-sm text-on-surface font-semibold">Pre-Trade Risk Engine (SEC 15c3-5)</span></div>
            <span className="font-data-mono-sm text-data-mono-sm px-1.5 rounded bg-secondary-container/15 text-secondary font-bold">STRICT GATING ACTIVE</span>
          </div>
          <div className="grid grid-cols-2 gap-space-xs">
            <div className="bg-surface-container rounded p-space-sm">
              <div className="flex justify-between font-label-sm text-label-sm text-outline uppercase"><span>Daily Loss Circuit Breaker</span><span className="font-data-mono-sm text-secondary">{r.dailyLoss.pct}</span></div>
              <div className="flex items-baseline justify-between my-1"><span className="font-data-mono-lg text-data-mono-lg font-bold text-on-surface">{r.dailyLoss.used}</span><span className="font-data-mono-sm text-data-mono-sm text-outline">{r.dailyLoss.threshold}</span></div>
              <div className="w-full bg-surface-container-high h-1 rounded-full overflow-hidden"><div className="bg-secondary h-full" style={{ width: `${Math.max(r.dailyLoss.bar, 0.5)}%` }} /></div>
            </div>
            <div className="bg-surface-container rounded p-space-sm">
              <div className="flex justify-between font-label-sm text-label-sm text-outline uppercase"><span>Gross Notional Exposure</span><span className="font-data-mono-sm text-on-surface">{r.gross.pct}</span></div>
              <div className="flex items-baseline justify-between my-1"><span className="font-data-mono-lg text-data-mono-lg font-bold text-primary">{r.gross.value}</span><span className="font-data-mono-sm text-data-mono-sm text-outline">{r.gross.max}</span></div>
              <div className="w-full bg-surface-container-high h-1 rounded-full overflow-hidden"><div className="bg-primary h-full" style={{ width: `${r.gross.bar}%` }} /></div>
            </div>
            <div className="bg-surface-container rounded p-space-sm">
              <div className="flex justify-between font-label-sm text-label-sm text-outline uppercase"><span>Concurrency Capacity</span><span className="font-data-mono-sm text-secondary">{r.concurrency.used} / {r.concurrency.total} Slotted</span></div>
              <div className="flex gap-1 my-2">{Array.from({ length: r.concurrency.total }, (_, i) => <span key={i} className={cx('h-1.5 flex-1 rounded-full', i < r.concurrency.used ? 'bg-secondary' : 'bg-surface-container-high')} />)}</div>
              <span className="font-data-mono-sm text-data-mono-sm text-on-surface-variant">{r.concurrency.allocated}</span>
            </div>
            <div className="bg-surface-container rounded p-space-sm">
              <div className="flex justify-between font-label-sm text-label-sm text-outline uppercase"><span>Single Ticker Net Liq Cap</span><span className="font-data-mono-sm text-secondary">{r.singleTicker.peak}</span></div>
              <div className="flex items-baseline justify-between my-1"><span className="font-data-mono-lg text-data-mono-lg font-bold text-on-surface">{r.singleTicker.value}</span><span className="font-data-mono-sm text-data-mono-sm text-outline">{r.singleTicker.note}</span></div>
              <div className="w-full bg-surface-container-high h-1 rounded-full overflow-hidden"><div className="bg-secondary h-full" style={{ width: `${r.singleTicker.bar}%` }} /></div>
            </div>
          </div>
          <div className="flex items-center justify-between bg-surface-container rounded p-space-sm">
            <div className="flex items-center gap-space-sm">
              <Icon name="fact_check" className="text-[20px] text-outline" />
              <div><span className="font-headline-sm text-headline-sm text-on-surface block">Fat-Finger Protection Sentry</span><span className="font-body-sm text-body-sm text-on-surface-variant">{r.fatFinger}</span></div>
            </div>
            <button type="button" role="switch" aria-checked={fatFinger} onClick={() => { setFatFinger((v) => !v); dispatch(pushToast(fatFinger ? 'Fat-finger sentry DISARMED' : 'Fat-finger sentry armed', fatFinger ? 'down' : 'up')); }} className="flex items-center gap-space-xs shrink-0">
              <span className={cx('w-9 h-5 rounded-full relative transition-colors', fatFinger ? 'bg-secondary-container' : 'bg-surface-container-highest')}><span className={cx('absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all', fatFinger ? 'left-[18px]' : 'left-0.5')} /></span>
              <span className={cx('font-data-mono-sm text-data-mono-sm font-bold', fatFinger ? 'text-secondary' : 'text-outline')}>{fatFinger ? 'ARMED' : 'OFF'}</span>
            </button>
          </div>
        </section>

        <section className="bg-surface-container-low rounded-lg p-space-md shadow-sm flex flex-col gap-space-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-space-xs"><Icon name="memory" className="text-[18px] text-primary" /><span className="font-headline-sm text-headline-sm text-on-surface font-semibold">Hardware &amp; Solarflare NIC Telemetry</span></div>
            <span className="font-data-mono-sm text-data-mono-sm text-outline">{h.blade}</span>
          </div>
          <div className="grid grid-cols-2 gap-space-xs">
            {[['CPU Utilization', h.cpu.pct, h.cpu], ['NUMA Memory Pool', h.memory.value, h.memory]].map(([label, v, x]) => (
              <div key={label} className="bg-surface-container rounded p-space-sm">
                <div className="flex justify-between font-label-sm text-label-sm text-outline uppercase"><span>{label}</span><span className="font-data-mono-md text-data-mono-md text-secondary font-bold normal-case">{v}</span></div>
                <span className="font-body-md text-body-md text-on-surface block my-1">{x.model}</span>
                <div className="w-1/3 bg-surface-container-high h-1 rounded-full overflow-hidden"><div className={cx('h-full', label.startsWith('CPU') ? 'bg-secondary' : 'bg-primary')} style={{ width: `${x.bar * 3}%` }} /></div>
                <span className="font-data-mono-sm text-data-mono-sm text-outline block mt-1">{x.note}</span>
              </div>
            ))}
          </div>
          <div className="bg-surface-container rounded p-space-sm space-y-space-xs">
            <div className="flex items-center justify-between gap-space-sm">
              <span className="font-headline-sm text-headline-sm text-on-surface flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-secondary" />{h.nic.name}</span>
              <span className="px-1.5 py-0.5 rounded bg-secondary-container/15 text-secondary font-data-mono-sm text-data-mono-sm font-bold">{h.nic.badge}</span>
            </div>
            <p className="font-body-sm text-body-sm text-on-surface-variant">Kernel bypass enabled on <span className="font-data-mono-sm text-primary">onload_eth0</span> and <span className="font-data-mono-sm text-primary">onload_eth1</span>. User-space TCP stack delivering sub-microsecond roundtrip times to NASDAQ cross-connect switches.</p>
            <div className="grid grid-cols-4 gap-space-xs text-center font-data-mono-sm text-data-mono-sm">
              {h.nicStats.map(([k, v, tone]) => <div key={k} className="bg-surface-container-lowest rounded p-space-xs"><span className="block text-outline">{k}</span><span className={cx('font-bold', TEXT[tone])}>{v}</span></div>)}
            </div>
          </div>
          <div className="flex items-center justify-between bg-surface-container-lowest rounded p-space-sm font-data-mono-sm text-data-mono-sm gap-space-sm">
            <span className="text-outline uppercase">Kernel Latency (Last 60s)</span>
            <svg className="w-40 h-5" preserveAspectRatio="none" viewBox="0 0 110 18"><path d={h.kernel.path} fill="none" stroke="#45fda3" strokeWidth="1.2" /></svg>
            <span className="text-outline">Min: <span className="text-secondary">{h.kernel.min}</span></span>
            <span className="text-outline">Avg: <span className="text-on-surface">{h.kernel.avg}</span></span>
            <span className="text-outline">Max: <span className="text-on-surface">{h.kernel.max}</span></span>
          </div>
        </section>

        <section className="bg-surface-container-low rounded-lg p-space-md shadow-sm flex flex-col gap-space-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-space-xs"><Icon name="terminal" className="text-[18px] text-primary" /><span className="font-headline-sm text-headline-sm text-on-surface font-semibold">Audit Engine &amp; Diagnostic Sinks</span></div>
            <span className="font-data-mono-sm text-data-mono-sm text-primary">{d.audit.engine}</span>
          </div>
          <div className="bg-surface-container rounded p-space-sm">
            <div className="flex items-center justify-between pb-space-xs">
              <span className="font-label-sm text-label-sm text-outline uppercase">Exchange Optical Interconnects</span>
              <button type="button" disabled={sweeping} onClick={sweep} className="px-space-sm py-0.5 rounded bg-surface-container-high text-on-surface font-label-sm text-label-sm flex items-center gap-1"><Icon name="network_ping" className={cx('text-[14px]', sweeping && 'animate-pulse')} />Sweep Pings</button>
            </div>
            <div className="grid grid-cols-4 gap-space-xs font-data-mono-sm text-data-mono-sm">
              {venues.map(([n, ms, line]) => {
                const slow = parseFloat(ms) > 5;
                return (
                  <div key={n} className="bg-surface-container-lowest rounded p-space-xs">
                    <span className="block text-on-surface-variant font-body-sm text-body-sm">{n}</span>
                    <div className="flex items-center justify-between"><span className={cx('font-data-mono-md text-data-mono-md font-bold', slow ? 'text-primary' : 'text-secondary')}>{ms}</span><span className={cx('w-1.5 h-1.5 rounded-full', slow ? 'bg-primary' : 'bg-secondary')} /></div>
                    <span className="text-outline">{line}</span>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="bg-surface-container-lowest rounded p-space-sm font-data-mono-sm text-data-mono-sm">
            <div className="flex items-center justify-between text-outline uppercase pb-1"><span>Real-Time OMS Event Log Stream</span><span>Retention: 365d ZSTD</span></div>
            {d.audit.log.map(([t, tag, msg]) => (
              <div key={t + tag} className="truncate"><span className="text-outline">{t} </span><span className={tag.includes('PTP') ? 'text-on-surface-variant' : 'text-secondary'}>{tag}</span><span className="text-on-surface"> {msg}</span></div>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-space-xs">
            <button type="button" onClick={() => { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' })), download: 'system-bundle.json' }); a.click(); URL.revokeObjectURL(a.href); }} className="py-1.5 rounded bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-md flex items-center justify-center gap-1"><Icon name="folder_zip" className="text-[16px]" />Export System Bundle (.tar.gz)</button>
            <button type="button" onClick={() => dispatch(pushToast('SEC 15c3-5 compliance audit generated: 0 exceptions', 'up'))} className="py-1.5 rounded bg-primary-container/30 hover:bg-primary-container/50 text-primary font-label-md text-label-md flex items-center justify-center gap-1"><Icon name="description" className="text-[16px]" />SEC 15c3-5 Compliance Audit</button>
          </div>
        </section>
      </div>
    </div>
  );
}

export default function SystemPage() {
  const query = useGetSystemQuery();
  return <QueryState query={query}>{(d) => <SystemView d={d} />}</QueryState>;
}
