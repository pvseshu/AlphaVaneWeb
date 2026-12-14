import { useState } from 'react';
import { IS_DEMO, REAL_API_BASE_URL } from '../../services/dataMode';
import { cx } from '../../utils/cx';

const failed = new Set(); // tickers without a logo: skip the request on the next render

/**
 * Company logo (GET /api/logos/<ticker>, free public logo images cached by the API), shown as is - no tile.
 * No logo / demo mode -> the ticker's first letters in the same space, so rows always line up.
 */
export default function TickerLogo({ ticker, size = 20, className }) {
  const [broken, setBroken] = useState(() => IS_DEMO || failed.has(ticker));
  const box = { width: size, height: size };
  if (broken || !ticker) {
    return (
      <span
        style={{ ...box, fontSize: Math.max(8, Math.round(size * 0.42)) }}
        className={cx('shrink-0 inline-flex items-center justify-center text-outline font-bold leading-none', className)}
        aria-hidden="true"
      >
        {(ticker || '?').slice(0, 2)}
      </span>
    );
  }
  return (
    <img
      src={`${REAL_API_BASE_URL}/logos/${encodeURIComponent(ticker)}?v=2`}
      alt=""
      loading="lazy"
      style={box}
      className={cx('shrink-0 object-contain', className)}
      onError={() => {
        failed.add(ticker);
        setBroken(true);
      }}
    />
  );
}
