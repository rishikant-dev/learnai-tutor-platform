import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ClerkProvider } from '@clerk/react';
import './index.css';
import App from './App.jsx';

const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

function MissingClerkKeyNotice() {
  return (
    <div className="min-h-screen bg-[#100d10] flex items-center justify-center p-6 text-[#fff8ed]">
      <div className="liquid-glass-strong glass-control rounded-[28px] p-8 max-w-lg w-full space-y-4">
        <h1 className="text-2xl font-display font-medium text-[#fcfcfa]">Clerk Authentication Key Needed</h1>
        <p className="text-sm text-[#c5b9b8] leading-relaxed">
          Clerk SDK is installed and ready! Add your keys from{' '}
          <a
            href="https://dashboard.clerk.com"
            target="_blank"
            rel="noreferrer"
            className="text-[#e1b3aa] font-semibold underline"
          >
            dashboard.clerk.com
          </a>
          :
        </p>
        <div className="rounded-2xl bg-[#111314] border border-white/15 p-4 text-xs font-mono text-[#c7cece] space-y-2">
          <div>client/.env → VITE_CLERK_PUBLISHABLE_KEY=pk_test_...</div>
          <div>server/.env → CLERK_PUBLISHABLE_KEY=pk_test_...</div>
          <div>server/.env → CLERK_SECRET_KEY=sk_test_...</div>
        </div>
        <p className="text-xs text-[#c5b9b8]">
          After adding keys, run <code className="text-[#fff8ed] font-semibold">npm run build</code> and{' '}
          <code className="text-[#fff8ed] font-semibold">npm start</code>.
        </p>
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {PUBLISHABLE_KEY && PUBLISHABLE_KEY.startsWith('pk_') ? (
      <ClerkProvider publishableKey={PUBLISHABLE_KEY} afterSignOutUrl="/">
        <App />
      </ClerkProvider>
    ) : (
      <MissingClerkKeyNotice />
    )}
  </StrictMode>
);
