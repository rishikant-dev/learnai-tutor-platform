import { useEffect } from 'react';
import { motion } from 'framer-motion';

export function AmbientBackground() {
  useEffect(() => {
    let rafId = 0;
    const handlePointerMove = (e) => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        const target = e.target?.closest?.('.glass-control, .liquid-glass, .liquid-glass-strong');
        if (!target) return;
        const rect = target.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const mx = (((e.clientX - rect.left) / rect.width) * 100).toFixed(1);
        const my = (((e.clientY - rect.top) / rect.height) * 100).toFixed(1);
        const angle = (
          (Math.atan2(
            e.clientY - (rect.top + rect.height / 2),
            e.clientX - (rect.left + rect.width / 2)
          ) *
            180) /
            Math.PI +
          180
        ).toFixed(1);
        target.style.setProperty('--mx', `${mx}%`);
        target.style.setProperty('--my', `${my}%`);
        target.style.setProperty('--glass-angle', `${angle}deg`);
      });
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none bg-[#100d10]">
      {/* Atmospheric Mist + Crimson Optical Glow */}
      <div className="absolute -top-44 right-[10%] w-[38rem] h-[38rem] rounded-full bg-[#c7cece]/10 blur-[140px]" />
      <div className="absolute top-[28%] left-[12%] w-[28rem] h-[28rem] rounded-full bg-[#fa4f43]/8 blur-[130px]" />
      <div className="absolute -bottom-44 -left-20 w-[34rem] h-[34rem] rounded-full bg-[#496277]/14 blur-[140px]" />

      {/* Vertical Dotted Architectural Guides */}
      <div className="hidden lg:flex max-w-[1320px] mx-auto h-full justify-between px-10 opacity-45">
        <div className="exuvia-guide-line h-full" />
        <div className="exuvia-guide-line h-full" style={{ animationDelay: '-3s' }} />
        <div className="exuvia-guide-line h-full" style={{ animationDelay: '-6s' }} />
      </div>
    </div>
  );
}

export function PageTransition({ children, className = '' }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerGrid({ children, className = '' }) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.1 }}
      variants={{
        hidden: {},
        visible: { transition: { staggerChildren: 0.07 } },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className = '' }) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 18 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function GlassCard({ children, className = '', hover = false, ...props }) {
  return (
    <div
      className={`liquid-glass glass-control rounded-[24px] ${hover ? 'glass-hover' : ''} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function Badge({ children, tone = 'indigo', className = '' }) {
  const tones = {
    red: 'bg-[#fa4f43]/15 text-[#ff8f85] border-[#fa4f43]/40',
    crimson: 'bg-[#fa4f43]/15 text-[#ff8f85] border-[#fa4f43]/40',
    indigo: 'bg-white/10 text-[#fff8ed] border-white/25',
    cyan: 'bg-[#c7cece]/15 text-[#e6f0f5] border-[#c7cece]/35',
    emerald: 'bg-emerald-400/12 text-emerald-200 border-emerald-400/35',
    amber: 'bg-[#e1b3aa]/15 text-[#f2d0c9] border-[#e1b3aa]/35',
    rose: 'bg-[#e1b3aa]/15 text-[#fff8ed] border-[#e1b3aa]/35',
    slate: 'bg-white/[0.06] text-[#c5b9b8] border-white/15',
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium tracking-[0.06em] border backdrop-blur-md ${tones[tone] || tones.indigo} ${className}`}
    >
      {children}
    </span>
  );
}

export function ProgressRing({ value = 0, size = 78, strokeWidth = 7, label }) {
  const clamped = Math.max(0, Math.min(100, value));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg className="-rotate-90" width={size} height={size}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="rgba(255,239,232,0.12)"
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="url(#learnAiRingGrad)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
        />
        <defs>
          <linearGradient id="learnAiRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fff8ed" />
            <stop offset="55%" stopColor="#e1b3aa" />
            <stop offset="100%" stopColor="#fa4f43" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-sm font-semibold text-[#fff8ed]">{Math.round(clamped)}%</span>
        {label && <span className="text-[10px] text-[#c5b9b8]">{label}</span>}
      </div>
    </div>
  );
}

export function GlassInput({ label, error, className = '', ...props }) {
  return (
    <label className="block space-y-1.5">
      {label && (
        <span className="block exuvia-label text-[#c5b9b8]">{label}</span>
      )}
      <input
        className={`w-full rounded-2xl bg-[#171a1c]/80 border border-white/18 px-4 py-3 text-sm text-[#fff8ed] placeholder:text-[#c5b9b8]/55 focus:outline-none focus:border-white/55 focus:bg-[#1d2022] backdrop-blur-md transition-all ${className}`}
        {...props}
      />
      {error && <span className="text-xs text-[#fa4f43]">{error}</span>}
    </label>
  );
}
