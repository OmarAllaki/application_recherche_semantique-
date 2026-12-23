import { useEffect } from "react";

export default function Toast({ message, type = "success", onClose }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const colors =
    type === "error"
      ? "bg-red-500"
      : "bg-emerald-500";

  return (
    <div className={`fixed bottom-4 right-4 z-50 text-white px-4 py-3 rounded-xl shadow-lg ${colors}`}>
      {message}
    </div>
  );
}