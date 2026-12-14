import { Link, useParams, useSearchParams } from 'react-router-dom';
import Icon from '../../components/common/Icon';
import QueryState from '../../components/common/QueryState';
import { useGetStockQuery } from '../../services/api';
import { IS_DEMO, resourceLabel } from '../../services/dataMode';
import ExecutionLayout from './ExecutionLayout';
import IntelligenceLayout from './IntelligenceLayout';

const LAYOUTS = { execution: ExecutionLayout, intelligence: IntelligenceLayout };
const AVAILABLE = ['AAPL', 'NVDA'];

function NoCoverage({ ticker }) {
  return (
    <div className="bg-surface-container-low rounded-lg p-space-xl min-h-[50vh] flex flex-col items-center justify-center gap-space-sm text-center">
      <Icon name="query_stats" className="text-[36px] text-primary" />
      <h1 className="font-headline-lg text-headline-lg text-on-surface">{ticker}</h1>
      <p className="font-data-mono-sm text-data-mono-sm text-outline max-w-md">
        No {IS_DEMO ? 'demo ' : ''}data at <span className="text-on-surface">{resourceLabel(`stocks/${ticker}`)}</span>.{IS_DEMO && ' Demo detail feeds are provisioned for:'}
      </p>
      {IS_DEMO && <div className="flex gap-space-xs">
        {AVAILABLE.map((t) => (
          <Link key={t} to={`/stock/${t}`} className="px-space-md py-1 rounded bg-surface-container-high text-primary font-data-mono-md text-data-mono-md font-bold hover:bg-surface-bright">
            {t}
          </Link>
        ))}
      </div>}
    </div>
  );
}

export default function StockDetailPage() {
  const { ticker = 'AAPL' } = useParams();
  // Real mode: ?view=execution shows the order-ticket layout, default is the intelligence layout.
  const [params, setParams] = useSearchParams();
  const view = params.get('view') === 'execution' ? 'execution' : 'intelligence';
  const query = useGetStockQuery(IS_DEMO ? ticker : { ticker, layout: view });
  if (query.isError && query.error?.status === 404) return <NoCoverage ticker={ticker.toUpperCase()} />;
  return (
    <QueryState query={query}>
      {(s) => {
        const Layout = LAYOUTS[s.layout] ?? ExecutionLayout;
        return (
          <>
            {!IS_DEMO && (
              <div className="flex justify-end gap-space-xs mb-space-xs font-label-sm text-label-sm">
                {['intelligence', 'execution'].map((v) => (
                  <button key={v} type="button" onClick={() => setParams(v === 'execution' ? { view: v } : {})}
                    className={v === view ? 'px-space-sm py-0.5 rounded bg-surface-container-high text-primary font-semibold' : 'px-space-sm py-0.5 rounded text-outline hover:text-on-surface'}>
                    {v === 'execution' ? 'Trade view' : 'Analysis view'}
                  </button>
                ))}
              </div>
            )}
            <Layout s={s} />
          </>
        );
      }}
    </QueryState>
  );
}
