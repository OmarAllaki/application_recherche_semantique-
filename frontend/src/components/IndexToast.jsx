import { useEffect, useState } from 'react';

export default function IndexToast({ type = 'success', message, onClose }) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => {
      setVisible(false);
      setTimeout(() => onClose?.(), 150);
    }, 3500);
    return () => clearTimeout(t);
  }, [onClose]);

  if (!visible || !message) return null;

  const styles =
    type === 'error'
      ? 'border-red-200 bg-red-50 text-red-900'
      : 'border-teal-200 bg-teal-50 text-teal-900';

  return (
    <div
      className={`rounded-lg border px-4 py-3 text-sm shadow-sm transition-opacity ${styles}`}
      role="status"
      aria-live="polite"
    >
      {message}
    </div>
  );
}

