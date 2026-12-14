import { useDispatch, useSelector } from 'react-redux';
import Icon from '../common/Icon';
import { closeKillSwitchDialog, pushToast, selectUi, setKillSwitch } from '../../features/ui/uiSlice';

/** Level-3 modal (DESIGN.md elevation) confirming the global kill switch. */
export default function KillSwitchDialog() {
  const dispatch = useDispatch();
  const { killSwitchDialogOpen, killSwitchEngaged } = useSelector(selectUi);
  if (!killSwitchDialogOpen) return null;

  const confirm = () => {
    dispatch(setKillSwitch(!killSwitchEngaged));
    dispatch(
      pushToast(
        killSwitchEngaged
          ? 'Kill switch released - order routing resumed'
          : 'Kill switch engaged - all routes halted, working orders cancelled',
        killSwitchEngaged ? 'up' : 'down',
      ),
    );
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/60 flex items-center justify-center" onClick={() => dispatch(closeKillSwitchDialog())}>
      <div
        role="dialog"
        aria-modal="true"
        className="w-[420px] bg-surface-container rounded-lg ring-1 ring-surface-container-high shadow-[0_8px_24px_var(--elev-shadow)] p-space-xl flex flex-col gap-space-md"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-space-sm">
          <Icon name="warning" className="text-[22px] text-tertiary-container" />
          <h2 className="font-headline-md text-headline-md text-on-surface">
            {killSwitchEngaged ? 'Release Kill Switch?' : 'Engage Kill Switch?'}
          </h2>
        </div>
        <p className="font-body-sm text-body-sm text-on-surface-variant">
          {killSwitchEngaged
            ? 'Order routing to all gateways will resume. Armed Auto-Trade rules re-evaluate on the next tick.'
            : 'All working orders will be cancelled and every Auto-Trade rule suspended across paper and live accounts.'}
        </p>
        <div className="flex justify-end gap-space-sm">
          <button
            type="button"
            onClick={() => dispatch(closeKillSwitchDialog())}
            className="px-space-md py-1 rounded border border-surface-container-high text-on-surface font-label-md text-label-md hover:bg-surface-container-high"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={confirm}
            className={
              killSwitchEngaged
                ? 'px-space-md py-1 rounded bg-secondary-container text-surface-container-lowest font-label-md text-label-md font-semibold'
                : 'px-space-md py-1 rounded bg-tertiary-container text-white font-label-md text-label-md font-bold hover:brightness-110'
            }
          >
            {killSwitchEngaged ? 'Resume Routing' : 'HALT ALL TRADING'}
          </button>
        </div>
      </div>
    </div>
  );
}
