import Icon from '../../components/common/Icon';
import InfoTip, { TipRow } from '../../components/common/InfoTip';
import { cx } from '../../utils/cx';
import { ratingChip } from '../../utils/tones';

/* "What happened after past <rating> days" - the outcome study from the API (market/outcomes.py).
   Only this stock's own history; written so a user can judge the signal before acting on it. */

const pct = (v, d = 1) => (v == null ? '—' : `${v > 0 ? '+' : ''}${Number(v).toFixed(d)}%`);
const money = (v) => (v == null ? '—' : `$${Number(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
const signTone = (v) => (v == null ? 'text-on-surface' : v > 0 ? 'text-secondary' : v < 0 ? 'text-tertiary-container' : 'text-on-surface');
const title = (r) => r.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());

function Takeaway({ icon, tone, label, value, children }) {
  const T = { good: 'text-secondary bg-secondary/10', bad: 'text-tertiary-container bg-tertiary-container/10', warn: 'text-caution bg-caution/10', info: 'text-primary bg-primary/10' }[tone];
  return (
    <div className="bg-surface-container-lowest/70 rounded-lg p-space-sm flex gap-space-sm min-w-0">
      <span className={cx('w-8 h-8 shrink-0 rounded-lg flex items-center justify-center', T)}><Icon name={icon} className="text-[18px]" /></span>
      <div className="flex flex-col min-w-0">
        <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline">{label}</span>
        <span className={cx('font-data-mono-md text-data-mono-md font-bold', T.split(' ')[0])}>{value}</span>
        <span className="font-body-sm text-body-sm text-on-surface-variant">{children}</span>
      </div>
    </div>
  );
}

function takeaways(o, h20, isSell) {
  const out = [];
  const sig = h20.entries;
  const hit = sig ? sig.hit : h20.hit;
  const edge = hit - (h20.baseHit ?? 0);
  // Under 5 points is within noise. For sell ratings the signal "worked" when the price did NOT rise.
  const weak = Math.abs(edge) < 5;
  const good = isSell ? edge <= -5 : edge >= 5;
  const few = (sig?.n ?? 0) < 30;
  const name = title(o.rating);
  out.push({
    icon: 'balance', tone: weak ? 'warn' : good ? 'good' : 'bad', label: 'Edge vs a random day',
    value: `${edge > 0 ? '+' : ''}${edge} pts`,
    text: `${sig ? `After ${sig.n} new ${name} signals` : `After ${name} days`}, the price was higher a month later ${hit}% of the time, vs ${h20.baseHit}% after any day. ${
      weak ? 'Little difference from a random day.' : good ? (isSell ? 'Falls were more likely than usual.' : 'The rating has been a useful tilt.') : 'The rating pointed the wrong way here.'
    }${few ? ` Only ${sig?.n ?? 0} signals, so treat this with caution.` : ''}`,
  });
  const rs = h20.recentEntries;
  if (rs || h20.recent) {
    const rHit = rs ? rs.hit : h20.recent.hit;
    const drift = rHit - hit;
    out.push({
      icon: 'history', tone: Math.abs(drift) < 10 ? 'info' : (isSell ? drift < 0 : drift > 0) ? 'good' : 'warn', label: 'Last 12 months',
      value: `${rHit}% higher`,
      text: `${rs ? `${rs.n} new ${name} signal${rs.n === 1 ? '' : 's'} in the past year, avg ${pct(rs.avg)} a month later.` : `${h20.recent.n} ${name} days in the past year, avg ${pct(h20.recent.avg)}.`} ${
        Math.abs(drift) < 10 ? 'In line with the long-run record.' : drift < 0 ? 'Weaker than the long-run record.' : 'Stronger than the long-run record.'
      }`,
    });
  }
  out.push({
    icon: 'south', tone: 'warn', label: 'Typical dip within a month',
    value: `${pct(h20.mae)} · ${money(o.levels.dip)}`,
    text: `Half the time the price dipped further than this at some point in the next 20 trading days; 1 in 4 fell past ${pct(h20.mae25)} (${money(o.levels.dipDeep)}).`,
  });
  out.push({
    icon: 'straighten', tone: 'info', label: 'Usual price a month later',
    value: `${money(o.levels.range[0])} – ${money(o.levels.range[1])}`,
    text: `Half of past outcomes ended between ${pct(h20.p25)} and ${pct(h20.p75)} from the signal day; applied to today's ${money(o.levels.price)}. Typical best run-up along the way ${pct(h20.mfe)}.`,
  });
  return out;
}

function Levels({ l }) {
  const pts = [
    { k: '1 in 4 dip', v: l.dipDeep, c: 'tertiary-container' },
    { k: 'Typical dip', v: l.dip, c: 'caution' },
    { k: 'Today', v: l.price, c: 'on-surface' },
    { k: 'Run-up', v: l.runUp, c: 'secondary' },
  ];
  const lo = Math.min(l.dipDeep, l.range[0]), hi = Math.max(l.runUp, l.range[1]);
  const pad = (hi - lo) * 0.08 || 1;
  const x = (v) => ((v - (lo - pad)) / (hi - lo + 2 * pad)) * 100;
  return (
    <div className="bg-surface-container-lowest/70 rounded-lg px-space-md pt-space-sm pb-space-md">
      <div className="flex items-center justify-between font-label-sm text-label-sm text-outline mb-space-md">
        <span className="uppercase tracking-wider">Today&apos;s price with past 1-month outcomes applied</span>
        <span>shaded = middle half of outcomes</span>
      </div>
      <div className="relative h-14">
        <div className="absolute top-[26px] left-0 right-0 h-1.5 rounded-full bg-surface-container-highest" />
        <div className="absolute top-[26px] h-1.5 rounded-full bg-primary/40" style={{ left: `${x(l.range[0])}%`, width: `${x(l.range[1]) - x(l.range[0])}%` }} />
        {pts.map((p, i) => (
          <div key={p.k}>
            <span className="absolute top-[23.5px] w-3 h-3 -translate-x-1/2 rounded-full ring-2 ring-surface-container-lowest" style={{ left: `${x(p.v)}%`, background: `rgb(var(--c-${p.c}))` }} />
            <span
              className={cx('absolute -translate-x-1/2 font-data-mono-sm text-data-mono-sm whitespace-nowrap', i % 2 ? 'top-[40px]' : 'top-0')}
              style={{ left: `${x(p.v)}%`, color: `rgb(var(--c-${p.c}))` }}
            >
              {p.k} {money(p.v)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Histogram({ bins, total }) {
  const max = Math.max(1, ...bins.map((b) => b.count));
  return (
    <div className="bg-surface-container-lowest/70 rounded-lg p-space-sm flex flex-col">
      <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline mb-space-xs">Return 1 month later · all {total.toLocaleString()} rated days</span>
      <div className="flex items-end gap-1 h-28">
        {bins.map((b) => (
          <div key={b.label} className="flex-1 h-full flex flex-col justify-end items-center group" title={`${b.label}: ${b.count} rated days (${((b.count / total) * 100).toFixed(1)}%)`}>
            <span className="font-data-mono-sm text-[10px] text-outline opacity-0 group-hover:opacity-100 transition-opacity">{((b.count / total) * 100).toFixed(0)}%</span>
            <div className={cx('w-full rounded-t transition-all group-hover:brightness-125', b.up ? 'bg-secondary/70' : 'bg-tertiary-container/70')} style={{ height: `${(b.count / max) * 82}%` }} />
          </div>
        ))}
      </div>
      <div className="flex gap-1 mt-1">
        {bins.map((b) => <span key={b.label} className="flex-1 text-center font-data-mono-sm text-[10px] leading-tight text-outline">{b.label.replace(' to ', '…')}</span>)}
      </div>
    </div>
  );
}

export default function SignalOutcomes({ o, ticker }) {
  const h20 = o.horizons.find((h) => h.h === 20) ?? o.horizons[0];
  const isSell = o.rating.includes('SELL');
  const items = takeaways(o, h20, isSell);
  const rows = [
    ['Higher · new signals', (h) => (h.entries ? `${h.entries.hit}%` : '—'), (h) => (h.entries ? `${h.entries.n} signals · avg ${pct(h.entries.avg)}` : '')],
    ['Higher · all rated days', (h) => `${h.hit}%`, (h) => `${h.n.toLocaleString()} days`],
    ['Higher · any day', (h) => `${h.baseHit}%`, (h) => `${(h.baseN ?? 0).toLocaleString()} days · avg ${pct(h.baseAvg)}`],
    ['Average return', (h) => pct(h.avg), null, (h) => signTone(h.avg)],
    ['Median return', (h) => pct(h.med), null, (h) => signTone(h.med)],
    ['Middle half', (h) => `${pct(h.p25)} … ${pct(h.p75)}`],
    ['Best / worst', (h) => `${pct(h.best)} / ${pct(h.worst)}`],
    ['Typical dip (low)', (h) => pct(h.mae), (h) => `1 in 4: ${pct(h.mae25)}`, () => 'text-caution'],
    ['Typical run-up (high)', (h) => pct(h.mfe), null, () => 'text-secondary'],
    ['Beat SPY', (h) => (h.beatSpy == null ? '—' : `${h.beatSpy}%`), (h) => `avg ${pct(h.alpha)} vs SPY`],
    ['Higher · last 12 months', (h) => (h.recentEntries ? `${h.recentEntries.hit}%` : h.recent ? `${h.recent.hit}%` : '—'),
      (h) => (h.recentEntries ? `${h.recentEntries.n} signals · ${h.recent?.n ?? 0} days` : h.recent ? `${h.recent.n} days` : 'none')],
  ];
  return (
    <section className="bg-surface-container-low rounded-lg p-space-md shadow-sm flex flex-col gap-space-sm">
      <div className="flex flex-wrap items-center justify-between gap-space-sm pb-space-xs border-b border-surface-container-high/40">
        <div className="flex items-center gap-space-xs">
          <Icon name="query_stats" className="text-[18px] text-primary" />
          <span className="font-headline-sm text-headline-sm font-semibold text-on-surface">What happened after past</span>
          <span className={cx('px-1.5 py-0.5 rounded font-data-mono-sm text-data-mono-sm font-bold', ratingChip(o.rating))}>{o.rating}</span>
          <span className="font-headline-sm text-headline-sm font-semibold text-on-surface">signals</span>
          <InfoTip accent="primary" label="How this is calculated" title="How to read this">
            <TipRow icon="dataset" label="Data">{ticker}&apos;s own daily signals and prices since {o.since.slice(0, 4)}. No model, no other stocks.</TipRow>
            <TipRow icon="calendar_month" label="Signals vs days">A <b>signal</b> is the day the rating turns {title(o.rating)}; each run counts once. <b>Rated days</b> counts every day it stayed {title(o.rating)}, so one 30-day run counts 30 times.</TipRow>
            <TipRow icon="south" label="Dip / run-up">Lowest low and highest high between the next day and day N, against that day&apos;s close.</TipRow>
            <TipRow icon="balance" label="Any day">The same numbers for every day in the history, whatever the rating: the bar the rating has to beat.</TipRow>
            <p className="m-0 font-body-sm text-body-sm text-outline">History, not a forecast and not investment advice.</p>
          </InfoTip>
        </div>
        <span className="font-data-mono-sm text-data-mono-sm text-outline">
          since {o.since.slice(0, 4)} · {h20.entries?.n ?? 0} new signals · rated {title(o.rating)} on {h20.n.toLocaleString()} of {(h20.baseN ?? 0).toLocaleString()} trading days · current run {o.run}d
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-space-xs">
        {items.map((t) => <Takeaway key={t.label} icon={t.icon} tone={t.tone} label={t.label} value={t.value}>{t.text}</Takeaway>)}
      </div>

      <Levels l={o.levels} />

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-space-xs">
        <div className="lg:col-span-3 bg-surface-container-lowest/70 rounded-lg p-space-sm overflow-x-auto">
          <table className="w-full font-data-mono-sm text-data-mono-sm">
            <thead>
              <tr className="text-outline">
                <th className="text-left font-normal pb-1">Trading days later →</th>
                {o.horizons.map((h) => <th key={h.h} className={cx('text-right font-semibold pb-1', h.h === 20 ? 'text-primary' : 'text-on-surface-variant')}>{h.h}{h.h === 20 ? ' (~1 mo)' : h.h === 60 ? ' (~3 mo)' : ' (~1 wk)'}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, main, sub, tone]) => (
                <tr key={label} className="border-t border-outline-variant/20">
                  <td className="py-1 pr-space-sm text-outline whitespace-nowrap">{label}</td>
                  {o.horizons.map((h) => (
                    <td key={h.h} className="py-1 text-right align-top">
                      <div className={cx('font-semibold', tone ? tone(h) : 'text-on-surface')}>{main(h)}</div>
                      {sub && sub(h) && <div className="text-[11px] text-outline">{sub(h)}</div>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="lg:col-span-2">
          {o.dist20 && <Histogram bins={o.dist20} total={h20.n} />}
        </div>
      </div>

      <p className="m-0 font-label-sm text-label-sm text-outline">
        {ticker}&apos;s own history only. Past outcomes do not guarantee future ones; not investment advice.
      </p>
    </section>
  );
}
