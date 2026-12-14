import { cx } from '../../utils/cx';
import { KINDS } from './newsKinds';

/** What sort of story it is (NEWS / RUMOR / VIEW / PREVIEW / RECAP). Text label + tooltip, so it is not colour-only. */
const KIND_BY = Object.fromEntries(KINDS.map((k) => [k.value, k]));

export default function KindTag({ kind }) {
  const k = KIND_BY[kind];
  if (!k) return null;
  return (
    <span title={k.tip} className={cx('px-1 rounded border font-data-mono-sm text-[10px] uppercase tracking-wide', k.cls)}>
      {k.label}
    </span>
  );
}
