import { pushToast } from '../features/ui/uiSlice';

/**
 * Submit an order and toast the real outcome. The real API answers 422 for a rejected order
 * (kill switch, no broker for live, not enough shares/cash) and FILLED / WORKING otherwise;
 * the demo transport just acknowledges. Returns true when the order was accepted.
 */
export async function routeOrder(submitOrder, order, dispatch, okMessage, okTone) {
  const res = await submitOrder(order);
  if (res.error) {
    dispatch(pushToast(`Order not placed: ${String(res.error.data ?? res.error.status)}`, 'down'));
    return false;
  }
  const status = res.data?.status;
  const detail = status ? ` · ${status}${res.data.reason ? ` (${res.data.reason})` : ''}` : '';
  dispatch(pushToast(`${okMessage}${detail}`, okTone));
  return true;
}
