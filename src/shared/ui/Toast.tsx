import { useEffect } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { toastDismissed } from '../../features/feed/model/uiSlice';
import { IconButton } from './IconButton';

export function Toast() {
  const dispatch = useAppDispatch();
  const message = useAppSelector((state) => state.ui.toast);
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => dispatch(toastDismissed()), 5000);
    return () => window.clearTimeout(timer);
  }, [message, dispatch]);
  return (
    <div className={`toast${message ? ' toast--visible' : ''}`} role="status" aria-live="polite">
      {message && (
        <>
          <CheckCircle2 size={20} aria-hidden="true" />
          <span>{message}</span>
          <IconButton label="Dismiss notification" onClick={() => dispatch(toastDismissed())}>
            <X size={17} />
          </IconButton>
        </>
      )}
    </div>
  );
}
