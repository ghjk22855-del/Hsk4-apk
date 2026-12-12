import { useState, useEffect } from 'react';
import { WifiOff } from 'lucide-react';

export function OfflineIndicator() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2.5 rounded-xl bg-amber-950/95 border border-amber-700/70 px-3.5 py-2.5 text-xs font-semibold text-amber-200 shadow-xl backdrop-blur-md"
      role="status"
      aria-live="polite"
    >
      <WifiOff className="w-4 h-4 text-amber-400 shrink-0" />
      <span>Режими офлайн · Ҳамаи дарсҳо дастрасанд</span>
    </div>
  );
}
