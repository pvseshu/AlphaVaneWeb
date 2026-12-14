import { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import Icon from '../../components/common/Icon';
import QueryState from '../../components/common/QueryState';
import { useCreateAlertMutation, useGetAlertsQuery } from '../../services/api';
import { IS_DEMO } from '../../services/dataMode';
import { addRule, muteFor, selectAlerts, setArmed } from '../../features/alerts/alertsSlice';
import { pushToast } from '../../features/ui/uiSlice';
import { cx } from '../../utils/cx';

const ROUTE = {
  oms: 'bg-primary-container/25 text-primary',
  plain: 'bg-surface-container-high text-on-surface-variant',
  danger: 'bg-error-container text-error font-bold',
  warn: 'bg-tertiary-container/80 text-white font-bold',
};
const LEVEL = { INFO: 'text-primary', DISPATCH: 'text-secondary', HEARTBEAT: 'text-secondary-container', RETRY: 'text-tertiary' };
const now = () => new Date().toTimeString().slice(0, 8) + '.' + String(Date.now() % 1000).padStart(3, '0');

function Kpis({ k }) {
  const card = 'bg-surface-container-low p-space-sm rounded-lg flex flex-col justify-between shadow-sm';
  const head = (label, icon, tone) => (
    <div className="flex items-center justify-between text-outline">
      <span className="font-label-sm text-label-sm uppercase tracking-wider">{label}</span>
      <Icon name={icon} className={cx('text-[16px]', tone)} />
    </div>
  );
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-space-xs">
      <div className={card}>
        {head('Configured Rules', 'rule', 'text-primary')}
        <div className="flex items-baseline justify-between my-1">
          <span className="font-data-mono-lg text-data-mono-lg font-bold text-on-surface">{k.rules.active} <span className="text-secondary text-data-mono-sm font-medium">ACTIVE</span></span>
          <span className="font-data-mono-sm text-data-mono-sm text-outline">{k.rules.paused} PAUSED</span>
        </div>
        <div className="w-full bg-surface-container-high h-1 rounded-full overflow-hidden"><div className="bg-secondary h-full" style={{ width: `${k.rules.pct}%` }} /></div>
      </div>
      <div className={card}>
        {head('24H Dispatched Signals', 'send', 'text-secondary')}
        <div className="flex items-baseline justify-between my-1">
          <span className="font-data-mono-lg text-data-mono-lg font-bold text-on-surface">{k.dispatched.value} <span className="text-secondary text-data-mono-sm font-medium">{k.dispatched.delta}</span></span>
          <span className="font-data-mono-sm text-data-mono-sm text-on-surface">{k.dispatched.sla}</span>
        </div>
        <span className="font-data-mono-sm text-data-mono-sm text-outline">Delivery Rate <span className="text-primary font-bold">{k.dispatched.acks}</span></span>
      </div>
      <div className={card}>
        {head('Dispatch Latency (P95)', 'speed', 'text-secondary')}
        <div className="flex items-baseline justify-between my-1">
          <span className="font-data-mono-lg text-data-mono-lg font-bold text-secondary">{k.latency.value} <span className="text-outline text-data-mono-sm font-normal">{k.latency.ipc}</span></span>
          <span className="font-data-mono-sm text-data-mono-sm text-on-surface">{k.latency.slack}</span>
        </div>
        <span className="font-data-mono-sm text-data-mono-sm text-outline flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-secondary" />{k.latency.jitter}</span>
      </div>
      <div className={card}>
        {head('DLQ / Drop Monitor', 'report', 'text-tertiary')}
        <div className="flex items-baseline justify-between my-1">
          <span className="font-data-mono-lg text-data-mono-lg font-bold text-on-surface">{k.dlq.dropped} <span className="text-secondary text-data-mono-sm font-medium">DROPPED</span></span>
          <span className="font-data-mono-sm text-data-mono-sm text-on-surface">{k.dlq.retry}</span>
        </div>
        <div className="flex justify-between font-data-mono-sm text-data-mono-sm text-outline"><span>SQS Ingest</span><span className="text-on-surface">{k.dlq.backlog}</span></div>
      </div>
      <div className={card}>
        <div className="flex items-center justify-between text-outline">
          <span className="font-label-sm text-label-sm uppercase tracking-wider">Dispatcher Engine</span>
          <span className="w-2 h-2 rounded-full bg-secondary animate-pulse" />
        </div>
        <div className="flex items-baseline justify-between my-1">
          <span className="font-data-mono-md text-data-mono-md font-bold text-secondary">{k.engine.state}</span>
          <span className="font-data-mono-sm text-data-mono-sm px-1 rounded bg-primary/15 text-primary">{k.engine.sync}</span>
        </div>
        <div className="flex justify-between font-data-mono-sm text-data-mono-sm text-outline"><span>{k.engine.router}</span><span className="flex items-center gap-1 text-on-surface"><Icon name="sync" className="text-[14px]" />Flush Cache</span></div>
      </div>
    </div>
  );
}

function AlertsView({ d }) {
  const dispatch = useDispatch();
  const { created, armed, mutedUntil } = useSelector(selectAlerts);
  const muted = mutedUntil && mutedUntil > Date.now();
  const [cat, setCat] = useState('all');
  const [q, setQ] = useState('');
  const [frozen, setFrozen] = useState(false);
  const [log, setLog] = useState(d.log);
  const [json, setJson] = useState(null);
  const c = d.composer;
  const [form, setForm] = useState({ target: 'MSFT', metric: c.metrics[0], op: c.operators[0], threshold: '82.50', dests: Object.fromEntries(c.destinations.map((x) => [x.key, x.checked])), throttle: 15, chime: true });

  const rules = useMemo(() => {
    const s = q.trim().toLowerCase();
    return [...created, ...d.rules]
      .filter((r) => cat === 'all' || r.category === cat)
      .filter((r) => !s || [r.id, r.target, r.condition, ...r.routes.map((x) => x[0])].join(' ').toLowerCase().includes(s));
  }, [created, d.rules, cat, q]);

  const pushLog = (entry) => !frozen && setLog((l) => [{ time: now(), ...entry }, ...l].slice(0, 50));

  const [createAlert] = useCreateAlertMutation();
  const commit = async () => {
    if (!IS_DEMO) {
      // Real mode: the rule is saved in Postgres and checked on each daily close (in-app alerts only).
      const res = await createAlert({ target: form.target, metric: form.metric, op: form.op, threshold: form.threshold });
      if (res.error) return dispatch(pushToast(`Alert not saved: ${String(res.error.data)}`, 'down'));
      return dispatch(pushToast(`Alert ${res.data.id} saved for ${res.data.target}: ${res.data.condition}`, 'up'));
    }
    const routes = c.destinations.filter((x) => form.dests[x.key]).map((x) => [x.label.split(' ')[0].toUpperCase(), x.key === 'oms' ? 'oms' : x.key === 'pager' ? 'danger' : 'plain']);
    dispatch(addRule({ target: form.target.toUpperCase(), universe: 'EQUITY', category: 'price', condition: `${form.metric} ${form.op.split(' ')[0]} ${form.threshold}`, detail: `Throttle ${form.throttle}m · Composed just now`, routes, live: true }));
    pushLog({ level: 'INFO', text: `New rule armed for ${form.target.toUpperCase()}: ${form.metric} ${form.op.split(' ')[0]} ${form.threshold}`, result: `→ ${routes.length} destinations registered`, resultTone: 'up' });
    dispatch(pushToast(`Rule committed & armed for ${form.target.toUpperCase()}`, 'up'));
  };

  const mock = () => {
    pushLog({ level: 'DISPATCH', text: `[MOCK] ${form.target.toUpperCase()} ${form.metric} test payload`, result: `→ ${c.webhook} (200 OK 1.6ms)`, resultTone: 'up', json: true });
    if (form.chime) {
      try {
        const ctx = new AudioContext();
        [880, 1320].forEach((f, i) => {
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          o.frequency.value = f;
          g.gain.value = 0.04;
          o.connect(g).connect(ctx.destination);
          o.start(ctx.currentTime + i * 0.12);
          o.stop(ctx.currentTime + i * 0.12 + 0.1);
        });
      } catch {
        /* audio unavailable */
      }
    }
  };

  return (
    <div className="flex flex-col w-full space-y-space-md">
      <Kpis k={d.kpis} />
      <div className="flex flex-wrap items-center justify-between gap-space-sm">
        <div className="flex flex-wrap items-center gap-space-xs">
          <span className="font-label-sm text-label-sm text-outline uppercase">Filter:</span>
          {d.categories.map((x) => (
            <button key={x.key} type="button" onClick={() => setCat(x.key)} className={cx('px-space-sm py-1 rounded font-data-mono-sm text-data-mono-sm', cat === x.key ? 'bg-primary-container text-on-primary-container font-bold' : 'bg-surface-container-low text-on-surface hover:bg-surface-container')}>
              {x.label} ({x.count})
            </button>
          ))}
        </div>
        <div className="flex items-center gap-space-xs">
          <div className="flex items-center bg-surface-container-low rounded px-space-sm py-1 w-64">
            <Icon name="filter_list" className="text-[16px] text-outline mr-1" />
            <input value={q} onChange={(e) => setQ(e.target.value)} className="bg-transparent font-data-mono-sm text-data-mono-sm text-on-surface focus:outline-none w-full placeholder:text-outline" placeholder="Search rules, tickers, channels..." />
          </div>
          <button type="button" onClick={() => { dispatch(setArmed(!armed)); dispatch(pushToast(armed ? 'All rules disarmed' : 'All rules armed', armed ? 'down' : 'up')); }} className={cx('px-space-sm py-1 rounded font-data-mono-sm text-data-mono-sm font-bold flex items-center gap-1', armed ? 'bg-secondary-container/15 text-secondary' : 'bg-surface-container-low text-outline')}>
            <Icon name={armed ? 'play_arrow' : 'pause'} className="text-[14px]" /> {armed ? 'ARM ALL' : 'DISARMED'}
          </button>
          <button type="button" onClick={() => { dispatch(muteFor(muted ? 0 : 3600000)); dispatch(pushToast(muted ? 'Notifications unmuted' : 'Notifications muted for 1h')); }} className={cx('px-space-sm py-1 rounded font-data-mono-sm text-data-mono-sm font-bold flex items-center gap-1', muted ? 'bg-tertiary-container/30 text-tertiary' : 'bg-surface-container-low text-tertiary')}>
            <Icon name="notifications_off" className="text-[14px]" /> {muted ? 'MUTED' : 'MUTE 1H'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-space-sm items-start">
        <div className="xl:col-span-8 flex flex-col gap-space-sm">
          <section className="bg-surface-container-low rounded-lg p-space-sm shadow-sm">
            <div className="flex items-center justify-between pb-space-xs">
              <div className="flex items-center gap-space-sm">
                <span className="font-headline-sm text-headline-sm text-on-surface font-semibold">Rules Registry</span>
                <span className="font-data-mono-sm text-data-mono-sm text-outline">Real-Time Evaluation Engine</span>
              </div>
              <span className="font-data-mono-sm text-data-mono-sm text-outline">Heartbeat: <span className="text-secondary">100Hz tick tick</span></span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left font-data-mono-sm text-data-mono-sm">
                <thead>
                  <tr className="bg-surface-container-lowest text-outline font-label-sm text-label-sm uppercase">
                    <th className="py-1.5 px-space-sm font-medium">Rule ID</th>
                    <th className="py-1.5 px-space-sm font-medium">Target Universe</th>
                    <th className="py-1.5 px-space-sm font-medium">Trigger Condition</th>
                    <th className="py-1.5 px-space-sm font-medium">Routing Destinations</th>
                  </tr>
                </thead>
                <tbody>
                  {rules.map((r) => (
                    <tr key={r.id} className={cx('hover:bg-surface-container transition-colors', !armed && 'opacity-60')}>
                      <td className="py-2 px-space-sm">
                        <span className={cx('flex items-center gap-1 font-bold', r.risk ? 'text-tertiary' : r.live ? 'text-primary' : 'text-outline')}>
                          <Icon name={r.risk ? 'shield' : 'bolt'} className="text-[16px]" /> #{r.id}
                        </span>
                      </td>
                      <td className="py-2 px-space-sm whitespace-nowrap"><span className="px-1.5 py-0.5 rounded bg-surface-container text-on-surface font-bold mr-1">{r.target}</span><span className="text-outline text-[12px]">{r.universe}</span></td>
                      <td className="py-2 px-space-sm">
                        <span className={cx('block font-bold', r.risk ? 'text-tertiary' : 'text-on-surface')}>{r.condition}</span>
                        <span className="text-[12px] text-outline">{r.detail}</span>
                      </td>
                      <td className="py-2 px-space-sm whitespace-nowrap">
                        {r.routes.map(([label, kind]) => <span key={label} className={cx('px-1 py-0.5 rounded text-[12px] mr-1', ROUTE[kind])}>{label}</span>)}
                      </td>
                    </tr>
                  ))}
                  {rules.length === 0 && <tr><td colSpan={4} className="py-space-lg text-center text-outline">No rules match.</td></tr>}
                </tbody>
              </table>
            </div>
          </section>
          <section className="bg-surface-container-low rounded-lg p-space-sm shadow-sm">
            <div className="flex items-center justify-between pb-space-xs">
              <div className="flex items-center gap-space-xs">
                <Icon name="terminal" className="text-[18px] text-secondary" />
                <span className="font-headline-sm text-headline-sm text-on-surface font-semibold">Live Event Ingestion &amp; Dispatch Log</span>
                <span className={cx('w-2 h-2 rounded-full', frozen ? 'bg-outline' : 'bg-secondary animate-pulse')} />
              </div>
              <div className="flex items-center gap-space-xs font-label-sm text-label-sm">
                <button type="button" onClick={() => setFrozen((f) => !f)} className="px-space-sm py-0.5 rounded bg-surface-container text-on-surface-variant flex items-center gap-1"><Icon name={frozen ? 'play_arrow' : 'pause'} className="text-[14px]" />{frozen ? 'Resume Stream' : 'Freeze Stream'}</button>
                <button type="button" onClick={() => setLog([])} className="px-space-sm py-0.5 rounded bg-surface-container text-outline flex items-center gap-1"><Icon name="clear_all" className="text-[14px]" />Clear</button>
              </div>
            </div>
            <div className="bg-surface-container-lowest rounded p-space-sm space-y-space-sm font-data-mono-sm text-data-mono-sm min-h-[240px]">
              {log.map((e, i) => (
                <div key={e.time + i} className="flex items-start gap-space-sm">
                  <span className="text-outline shrink-0">{e.time}</span>
                  <span className={cx('font-bold shrink-0', LEVEL[e.level])}>{e.level}</span>
                  <span className="text-on-surface flex-1">{e.text}</span>
                  <span className={cx('shrink-0 max-w-[45%]', e.resultTone === 'up' ? 'text-secondary' : 'text-outline')}>{e.result}</span>
                  {e.json && <button type="button" onClick={() => setJson(e)} className="text-primary underline shrink-0">JSON</button>}
                </div>
              ))}
              {log.length === 0 && <div className="text-outline text-center py-space-lg">Log buffer cleared.</div>}
            </div>
            <div className="flex items-center justify-between pt-space-xs font-data-mono-sm text-data-mono-sm text-outline">
              <span>Buffer: 1,024 events retained in ring memory</span>
              <span>Audit Stream Sync: <span className={frozen ? 'text-tertiary font-bold' : 'text-secondary font-bold'}>{frozen ? 'FROZEN' : 'ONLINE'}</span></span>
            </div>
          </section>
        </div>

        <div className="xl:col-span-4 flex flex-col gap-space-sm">
          <section className="bg-surface-container-low rounded-lg p-space-sm shadow-sm space-y-space-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-space-xs"><Icon name="notification_add" className="text-[18px] text-primary" /><span className="font-headline-sm text-headline-sm text-on-surface font-semibold">Dispatch Rule Composer</span></div>
              <span className="font-data-mono-sm text-data-mono-sm text-primary font-bold">NEW DRAFT</span>
            </div>
            <div className="grid grid-cols-2 gap-space-xs font-label-sm text-label-sm">
              <label className="flex flex-col gap-1 text-outline uppercase">Target Asset / Pair
                <input value={form.target} onChange={(e) => setForm({ ...form, target: e.target.value })} className="bg-surface-container-lowest rounded px-space-sm py-1 font-data-mono-md text-data-mono-md text-on-surface font-bold focus:outline-none focus:ring-1 focus:ring-primary normal-case" />
              </label>
              <label className="flex flex-col gap-1 text-outline uppercase">Condition Metric
                <select value={form.metric} onChange={(e) => setForm({ ...form, metric: e.target.value })} className="bg-surface-container-lowest rounded px-space-sm py-1 font-data-mono-sm text-data-mono-sm text-on-surface focus:outline-none normal-case">
                  {c.metrics.map((m) => <option key={m}>{m}</option>)}
                </select>
              </label>
              <label className="flex flex-col gap-1 text-outline uppercase">Condition Operator
                <select value={form.op} onChange={(e) => setForm({ ...form, op: e.target.value })} className="bg-surface-container-lowest rounded px-space-sm py-1 font-data-mono-sm text-data-mono-sm text-on-surface focus:outline-none normal-case">
                  {c.operators.map((o) => <option key={o}>{o}</option>)}
                </select>
              </label>
              <label className="flex flex-col gap-1 text-outline uppercase">Target Threshold
                <input value={form.threshold} onChange={(e) => setForm({ ...form, threshold: e.target.value })} className="bg-surface-container-lowest rounded px-space-sm py-1 font-data-mono-md text-data-mono-md text-on-surface font-bold focus:outline-none focus:ring-1 focus:ring-primary" />
              </label>
            </div>
            <div>
              <span className="font-label-sm text-label-sm text-outline uppercase">Dispatch Destinations &amp; Webhooks</span>
              <div className="grid grid-cols-2 gap-space-xs mt-1">
                {c.destinations.map((x) => (
                  <label key={x.key} className="flex items-center gap-space-xs bg-surface-container-lowest rounded px-space-sm py-1 font-data-mono-sm text-data-mono-sm text-on-surface cursor-pointer">
                    <input type="checkbox" checked={form.dests[x.key]} onChange={(e) => setForm({ ...form, dests: { ...form.dests, [x.key]: e.target.checked } })} className="accent-primary w-3.5 h-3.5" />
                    {x.label}
                  </label>
                ))}
              </div>
            </div>
            <div className="bg-surface-container-lowest rounded p-space-sm space-y-1">
              <div className="flex items-center justify-between font-label-sm text-label-sm text-outline uppercase"><span>Custom Webhook Endpoint (HMAC SHA-256)</span><span className="text-secondary font-data-mono-sm">ACTIVE 200</span></div>
              <div className="font-data-mono-sm text-data-mono-sm text-on-surface bg-surface-container rounded px-space-xs py-1 truncate">{c.webhook}</div>
              <div className="flex items-center justify-between font-data-mono-sm text-[12px] text-outline">
                <span>Secret: {c.secret}</span>
                <button type="button" onClick={() => dispatch(pushToast('Signing key rotated (HMAC SHA-256)'))} className="text-primary hover:underline">Regenerate Signing Key</button>
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between font-label-sm text-label-sm"><span className="text-outline uppercase">Throttle / Debounce Window</span><span className="font-data-mono-sm text-data-mono-sm text-primary font-bold">{form.throttle} Minutes</span></div>
              <input type="range" min="0" max="60" value={form.throttle} onChange={(e) => setForm({ ...form, throttle: +e.target.value })} className="w-full h-1 bg-surface-container-high rounded appearance-none cursor-pointer accent-primary" />
              <div className="flex justify-between font-data-mono-sm text-[12px] text-outline"><span>Realtime (0m)</span><span>15m</span><span>30m</span><span>60m (Max)</span></div>
            </div>
            <div className="flex items-center justify-between bg-surface-container-lowest rounded p-space-sm">
              <div className="flex items-center gap-space-xs">
                <Icon name="volume_up" className="text-[18px] text-secondary" />
                <div><span className="font-label-md text-label-md text-on-surface block">Terminal Acoustic Chime</span><span className="font-data-mono-sm text-[12px] text-outline">Synthesized 880Hz dual sine burst</span></div>
              </div>
              <button type="button" role="switch" aria-checked={form.chime} onClick={() => setForm({ ...form, chime: !form.chime })} className={cx('w-9 h-5 rounded-full relative transition-colors', form.chime ? 'bg-secondary-container' : 'bg-surface-container-highest')}>
                <span className={cx('absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all', form.chime ? 'left-[18px]' : 'left-0.5')} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-space-xs">
              <button type="button" onClick={commit} className="py-1.5 rounded bg-primary text-on-primary font-label-md text-label-md font-semibold flex items-center justify-center gap-1"><Icon name="save" className="text-[16px]" />Commit &amp; Arm Rule</button>
              <button type="button" onClick={mock} className="py-1.5 rounded bg-surface-container-high hover:bg-surface-bright text-on-surface font-label-md text-label-md flex items-center justify-center gap-1"><Icon name="send_time_extension" className="text-[16px]" />Mock Dispatch</button>
            </div>
          </section>
          <section className="bg-surface-container-low rounded-lg p-space-sm shadow-sm space-y-space-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-space-xs"><Icon name="hub" className="text-[18px] text-secondary" /><span className="font-headline-sm text-headline-sm text-on-surface font-semibold">Destination Endpoints</span></div>
              <span className="font-data-mono-sm text-data-mono-sm text-secondary font-bold">ALL OPERATIONAL</span>
            </div>
            {d.endpoints.map((e) => (
              <div key={e.name} className="flex items-center justify-between bg-surface-container-lowest rounded p-space-sm font-data-mono-sm text-data-mono-sm">
                <div className="flex items-center gap-space-sm">
                  <span className={cx('w-2 h-2 rounded-full', e.state === 'up' ? 'bg-secondary' : 'bg-outline')} />
                  <div><span className="block text-on-surface font-bold">{e.name}</span><span className="text-[12px] text-outline">{e.detail}</span></div>
                </div>
                <div className="text-right"><span className={cx('block font-bold', e.state === 'up' ? 'text-secondary' : 'text-outline')}>{e.latency}</span><span className={cx('text-[12px]', e.status === 'DRAINED' ? 'text-secondary' : 'text-outline')}>{e.status}</span></div>
              </div>
            ))}
            <div className="bg-surface-container-lowest rounded p-space-sm">
              <div className="flex items-center justify-between font-data-mono-sm text-data-mono-sm"><span className="text-outline uppercase">Dispatch Jitter (Last 60 Ticks)</span><span className="text-secondary font-bold">{d.jitter.avg}</span></div>
              <svg className="w-full h-8 mt-1" preserveAspectRatio="none" viewBox="0 0 380 30"><path d={d.jitter.path} fill="none" stroke="#45fda3" strokeWidth="1.5" /><circle cx="380" cy="17" r="2.5" fill="#45fda3" /></svg>
            </div>
          </section>
        </div>
      </div>
      {json && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center" onClick={() => setJson(null)}>
          <div className="w-[520px] bg-surface-container rounded-lg ring-1 ring-surface-container-high shadow-[0_8px_24px_var(--elev-shadow)] p-space-md" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-space-xs"><span className="font-headline-sm text-headline-sm text-on-surface">Dispatch Payload</span><button type="button" onClick={() => setJson(null)}><Icon name="close" className="text-[18px] text-outline" /></button></div>
            <pre className="bg-surface-container-lowest rounded p-space-sm font-data-mono-sm text-data-mono-sm text-primary-fixed-dim overflow-x-auto">{JSON.stringify({ ts: json.time, level: json.level, message: json.text, delivery: json.result, signature: 'sha256=9f4a…e21c' }, null, 2)}</pre>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AlertsPage() {
  const query = useGetAlertsQuery();
  return <QueryState query={query}>{(d) => <AlertsView d={d} />}</QueryState>;
}
