import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 px-4 py-2.5 bg-amber-900/90 text-amber-100 border border-amber-700/60 rounded-full shadow-2xl backdrop-blur-md text-xs font-semibold animate-pulse"
    >
      <WifiOff className="w-4 h-4 text-amber-400 shrink-0" />
      <span>Working Offline &bull; Cached BCL HRMS files & offline data active</span>
    </div>
  );
};
