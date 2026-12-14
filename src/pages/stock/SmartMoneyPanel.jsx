import { useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../components/common/Icon';
import { useGetStockSmartMoneyQuery } from '../../services/api';
import { cx } from '../../utils/cx';
import { ACTION_CHIP, EVIDENCE_TONE, change, pct, price, toneOf, usd } from '../smartmoney/format';

/**
 * Stock page: what insiders, big investors and 5% owners did in this stock, as plain evidence lines
 * (each with the numbers behind it) plus the detail tables. Facts from SEC filings, not a forecast.
 */
const TD = 'py-0.5 pr-space-sm font-data-mono-sm text-data-mono-sm whitespace-nowrap';

function Stat({ label, value, tone }) {
  return (
    <div className="flex items-center justify-between font-data-mono-sm text-data-mono-sm py-0.5 border-b border-surface-container">
      <span className="text-outline">{label}</span>
      <span className={cx('font-semibold', tone)}>{value}</span>
    </div>
  );
}

function Window({ w, label }) {
  return (
    <div className="flex-1 min-w-[150px]">
      <div className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant mb-0.5">{label}</div>
      <Stat label="Open-market buys" value={`${w.buys} by ${w.buyers}`} tone={w.buys ? 'text-secondary' : ''} />
      <Stat label="Bought" value={usd(w.buyValue)} tone={w.buyValue ? 'text-secondary' : ''} />
      <Stat label="Officers/directors buying" value={w.execBuyers} />
      <Stat label="Sales" value={`${w.sells} by ${w.sellers}`} tone={w.sells ? 'text-error' : ''} />
      <Stat label="Sold" value={usd(w.sellValue)} tone={w.sellValue ? 'text-error' : ''} />
    </div>
  );
}

/** compact: narrow-column layout (stock page right rail) - cards and detail tables stack in one column. */
export default function SmartMoneyPanel({ ticker, compact = false }) {
  const { data: d, isLoading, isError, error } = useGetStockSmartMoneyQuery(ticker);
  const [open, setOpen] = useState(false);
  if (isLoading) return <div className={cx('skeleton bg-surface-container-low rounded-lg h-24', !compact && 'mb-space-sm')} />;
  if (isError) {
    if (error?.status === 404) return null; // ownership table not loaded yet
    return null;
  }
  if (!d) return null;
  const insCov = d.coverage?.insiders;
  const short = insCov && insCov.days < 90;
  const col = (wide) => (compact ? 'col-span-12' : `col-span-12 ${wide}`);
  return (
    <section className={cx('bg-surface-container-low rounded-lg p-space-md', compact ? 'shadow-sm' : 'mb-space-sm')}>
      <div className="flex flex-wrap items-center justify-between gap-space-xs mb-space-xs">
        <h2 className="font-headline-sm text-headline-sm text-on-surface flex items-center gap-1">
          <Icon name="groups" className="text-primary text-[18px]" /> Smart Money · {d.ticker}
          {!compact && <span className="font-data-mono-sm text-data-mono-sm text-outline font-normal ml-space-xs">insiders, big investors, 5% owners (SEC)</span>}
        </h2>
        <div className="flex items-center gap-space-sm">
          <button type="button" onClick={() => setOpen((o) => !o)} className="font-label-sm text-label-sm text-primary hover:underline flex items-center gap-0.5">
            {open ? 'Hide details' : 'Details'} <Icon name={open ? 'expand_less' : 'expand_more'} className="text-[16px]" />
          </button>
          <Link to={`/smart-money?tab=insiders&q=${d.ticker}`} className="font-label-sm text-label-sm text-primary hover:underline" title="Open in Smart Money">{compact ? 'Open →' : 'Open in Smart Money →'}</Link>
        </div>
        {compact && <span className="w-full -mt-1 font-data-mono-sm text-data-mono-sm text-outline">Insiders, big investors, 5% owners (SEC)</span>}
      </div>

      <div className={cx('grid grid-cols-1 gap-space-xs', !compact && 'lg:grid-cols-2')}>
        {d.evidence.map((e) => {
          const t = EVIDENCE_TONE[e.tone] ?? EVIDENCE_TONE.neutral;
          return (
            <div key={e.title} className="flex gap-space-xs bg-surface-container-lowest rounded p-space-xs">
              <div className={cx('w-1 rounded-full shrink-0', t.bar)} />
              <div className="min-w-0">
                <div className={cx('font-label-md text-label-md font-semibold flex items-center gap-1', t.text)}>
                  <Icon name={t.icon} className="text-[15px]" />{e.title}
                </div>
                <div className="font-body-sm text-body-sm text-on-surface-variant">{e.text}</div>
              </div>
            </div>
          );
        })}
      </div>

      {open && (
        <div className={cx('grid grid-cols-12 mt-space-sm', compact ? 'gap-space-md' : 'gap-gutter')}>
          <div className={col('xl:col-span-5')}>
            <div className="font-label-md text-label-md font-semibold text-on-surface mb-1">Insiders (Form 4, open market)</div>
            <div className="flex gap-space-md">
              <Window w={d.insiders.d90} label={short ? `Since ${insCov.first}` : 'Last 90 days'} />
              <Window w={d.insiders.d365} label={insCov && insCov.days < 365 ? `Since ${insCov.first}` : 'Last 12 months'} />
            </div>
            <div className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant mt-space-xs mb-0.5">Latest trades</div>
            {d.insiders.recent.length ? (
              <table className="w-full">
                <tbody>
                  {d.insiders.recent.slice(0, 6).map((t) => (
                    <tr key={t.key}>
                      <td className={cx(TD, 'text-outline')}>{t.filed}</td>
                      <td className={cx(TD, 'font-bold', t.side === 'BUY' ? 'text-secondary' : 'text-error')}>{t.side}</td>
                      <td className={cx(TD, 'max-w-[150px] truncate')} title={`${t.insider} · ${t.role}`}>{t.insider}</td>
                      <td className={cx(TD, 'text-right')}>{usd(t.value)}</td>
                      <td className={cx(TD, 'text-right text-outline')}>@ {price(t.price)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : <div className="font-data-mono-sm text-data-mono-sm text-outline">No open-market trades loaded.</div>}
            {short && <div className="font-data-mono-sm text-[10px] text-outline mt-1">Insider data in the database starts {insCov.first}; longer windows fill in as history is loaded.</div>}
          </div>

          <div className={col('xl:col-span-4')}>
            <div className="font-label-md text-label-md font-semibold text-on-surface mb-1">
              Big investors (13F) {d.funds.quarter && <span className="font-data-mono-sm text-data-mono-sm text-outline font-normal">· {d.funds.quarter}{d.funds.prevQuarter ? ` vs ${d.funds.prevQuarter}` : ''}</span>}
            </div>
            {d.funds.lines.length ? (
              <table className="w-full">
                <tbody>
                  {d.funds.lines.slice(0, 12).map((f) => (
                    <tr key={f.cik}>
                      <td className={cx(TD, 'max-w-[150px] truncate')} title={f.fund}>{f.fund}</td>
                      <td className={TD}><span className={cx('px-1 rounded text-[9px] font-bold', ACTION_CHIP[f.action])}>{f.action}</span></td>
                      <td className={cx(TD, 'text-right', toneOf(f.sharesChangePct))}>{f.action === 'NEW' ? '' : change(f.sharesChangePct)}</td>
                      <td className={cx(TD, 'text-right text-outline')} title="Share of the fund's portfolio">{f.weightPct ? `${f.weightPct.toFixed(1)}%` : ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : <div className="font-data-mono-sm text-data-mono-sm text-outline">None of the watched funds hold it.</div>}
            <div className="font-data-mono-sm text-[10px] text-outline mt-1">Quarter-end holdings, filed up to 45 days later. % = share of the fund's portfolio.</div>
          </div>

          <div className={col('xl:col-span-3')}>
            <div className="font-label-md text-label-md font-semibold text-on-surface mb-1">5% owners (13D / 13G, 12 months)</div>
            {d.stakes.length ? d.stakes.map((s) => (
              <div key={s.url} className="font-data-mono-sm text-data-mono-sm py-0.5 border-b border-surface-container">
                <span className={s.kind === 'ACTIVIST' ? 'text-tertiary font-bold' : 'text-on-surface-variant'}>{s.form.replace('SCHEDULE ', '')}</span>{' '}
                <span className="text-on-surface">{s.holders.join(', ')}</span>{' '}
                <span className="font-bold">{s.percent != null ? `${s.percent}%` : ''}</span>{' '}
                <span className="text-outline">{s.filed}</span>
              </div>
            )) : <div className="font-data-mono-sm text-data-mono-sm text-outline">No 5% filings loaded.</div>}
          </div>
        </div>
      )}
      <div className="font-data-mono-sm text-[10px] text-outline mt-space-xs">{d.note}</div>
    </section>
  );
}
