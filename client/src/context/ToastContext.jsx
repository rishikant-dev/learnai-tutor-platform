import { createContext, useContext, useState, useCallback } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'info') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const removeToast = (id) => setToasts((prev) => prev.filter((t) => t.id !== id));

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        <AnimatePresence>
          {toasts.map((t) => {
            const Icon =
              t.type === 'success' ? CheckCircle2 : t.type === 'error' ? AlertCircle : Info;
            const ring =
              t.type === 'success'
                ? 'border-emerald-400/40 text-emerald-300'
                : t.type === 'error'
                  ? 'border-[#fa4f43]/50 text-[#fa4f43]'
                  : 'border-white/25 text-[#c7cece]';
            return (
              <motion.div
                key={t.id}
                initial={{ opacity: 0, y: 18, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                className={`pointer-events-auto liquid-glass-strong glass-control rounded-2xl px-4 py-3 flex items-start gap-3 ${ring}`}
              >
                <Icon className="w-5 h-5 shrink-0 mt-0.5 relative z-10" />
                <p className="text-sm leading-snug text-[#fff8ed] flex-1 relative z-10">{t.message}</p>
                <button
                  onClick={() => removeToast(t.id)}
                  className="text-[#c5b9b8] hover:text-[#fff8ed] transition-colors relative z-10"
                >
                  <X className="w-4 h-4" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
