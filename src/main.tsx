import {createRoot} from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Clean up any stale dev service worker so API routes always reach Express directly
if (import.meta.env.DEV && 'serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then((regs) => {
    regs.forEach((r) => {
      if (r.active?.scriptURL.includes('dev-sw.js')) {
        void r.unregister();
      }
    });
  });
}

// Automatically register service worker for offline support and PWA installability
registerSW({
  immediate: true,
  onNeedRefresh() {
    console.log('New BCL HRMS version available, updating...');
  },
  onOfflineReady() {
    console.log('BCL HRMS is ready for offline and mobile/desktop operation.');
  },
});

createRoot(document.getElementById('root')!).render(<App />);

