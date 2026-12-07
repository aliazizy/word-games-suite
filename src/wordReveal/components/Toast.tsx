import React, { useEffect } from 'react';
import { ToastMessage } from '../types';
import { Info, CheckCircle2, AlertTriangle, AlertCircle, X } from 'lucide-react';

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
  duration?: number;
}

export const Toast: React.FC<ToastProps> = ({ toast, onDismiss, duration = 3500 }) => {
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      onDismiss();
    }, duration);
    return () => clearTimeout(timer);
  }, [toast, onDismiss, duration]);

  if (!toast) return null;

  const icons = {
    info: <Info size={18} color="#6366f1" />,
    success: <CheckCircle2 size={18} color="#10b981" />,
    warning: <AlertTriangle size={18} color="#f59e0b" />,
    error: <AlertCircle size={18} color="#ef4444" />,
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="wr-toast-container"
    >
      <div className="wr-toast">
        {icons[toast.type]}
        <span style={{ flex: 1, lineHeight: '1.4' }}>{toast.text}</span>
        <button
          onClick={onDismiss}
          style={{ border: 'none', background: 'transparent', color: 'var(--wr-text-faint)', cursor: 'pointer', padding: '2px' }}
          aria-label="Close notification"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
};
