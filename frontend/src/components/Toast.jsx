import { X } from 'lucide-react';

export default function Toast({ message, onClose }) {
  if (!message) return null;

  return (
    <div className="flex items-center justify-between gap-4 rounded-lg border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-900">
      <span>{message}</span>
      <button onClick={onClose} aria-label="Fermer" className="rounded-md p-1 hover:bg-teal-100">
        <X size={16} />
      </button>
    </div>
  );
}
