import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import Icon from '../common/Icon';
import { dismissToast } from '../../features/ui/uiSlice';
import { cx } from '../../utils/cx';

function Toast({ toast }) {
  const dispatch = useDispatch();
  useEffect(() => {
    const t = setTimeout(() => dispatch(dismissToast(toast.id)), 3500);
    return () => clearTimeout(t);
  }, [dispatch, toast.id]);
  const color = toast.tone === 'down' ? 'text-tertiary-container' : toast.tone === 'up' ? 'text-secondary' : 'text-primary';
  return (
    <div className="flex items-center gap-space-sm bg-surface-container ring-1 ring-surface-container-high rounded-lg px-space-md py-space-sm shadow-[0_8px_24px_var(--elev-shadow)]">
      <Icon name={toast.tone === 'down' ? 'error' : 'check_circle'} className={cx('text-[18px]', color)} />
      <span className="font-data-mono-sm text-data-mono-sm text-on-surface">{toast.message}</span>
    </div>
  );
}

export default function Toasts() {
  const toasts = useSelector((s) => s.ui.toasts);
  return (
    <div className="fixed bottom-10 right-4 z-[70] flex flex-col gap-space-xs">
      {toasts.map((t) => (
        <Toast key={t.id} toast={t} />
      ))}
    </div>
  );
}
