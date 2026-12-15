import { motion } from 'framer-motion';

export function HeroIllustration() {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
      className="relative w-full max-w-[500px] mx-auto"
    >
      {/* Exuvia Optical Scan HUD Panel */}
      <div className="exuvia-hud-card glass-control rounded-[22px] p-6 sm:p-7 relative overflow-hidden">
        {/* Corner Reticle Brackets */}
        <span className="pointer-events-none absolute top-3.5 left-3.5 w-3.5 h-3.5 border-t border-l border-white/60" />
        <span className="pointer-events-none absolute top-3.5 right-3.5 w-3.5 h-3.5 border-t border-r border-white/60" />
        <span className="pointer-events-none absolute bottom-3.5 left-3.5 w-3.5 h-3.5 border-b border-l border-white/60" />
        <span className="pointer-events-none absolute bottom-3.5 right-3.5 w-3.5 h-3.5 border-b border-r border-white/60" />

        <div className="flex items-center justify-between border-b border-white/15 pb-3 mb-5">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#fa4f43] shadow-[0_0_10px_#fa4f43]" />
            <span className="exuvia-label text-[#fff8ed]">OPTICAL SCAN · LEARN AI</span>
          </div>
          <span className="exuvia-label text-[#c5b9b8]">001 · LIVE</span>
        </div>

        <div className="grid grid-cols-12 gap-5 items-center">
          <div className="col-span-7 space-y-4">
            <div>
              <div className="font-display text-2xl sm:text-3xl font-light tracking-[-0.02em] text-[#fcfcfa]">
                FIELD TUTOR
              </div>
              <p className="text-xs text-[#c5b9b8] mt-1">
                Page-exact citation · MIT &amp; Stanford verified
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] font-mono text-[#c5b9b8]">
                <span>CITATION LOCK</span>
                <span className="text-[#fff8ed]">P. 14 / 100%</span>
              </div>
              <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: '88%' }}
                  transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
                  className="h-full rounded-full bg-gradient-to-r from-[#c7cece] via-[#e1b3aa] to-[#fa4f43]"
                />
              </div>
            </div>

            {/* Azimuth / Mastery Tick Ruler inspired by Exuvia Optical Scan */}
            <div className="pt-1">
              <div className="flex items-end justify-between">
                <div>
                  <div className="exuvia-label !text-[10px] text-[#c5b9b8]">MASTERY INDEX</div>
                  <div className="text-xl font-light text-[#fff8ed] font-display">96°</div>
                </div>
                <div className="flex items-end gap-1 h-5">
                  {[8, 12, 6, 15, 9, 18, 11, 14, 7, 12, 16, 8].map((h, i) => (
                    <span
                      key={i}
                      style={{ height: `${h}px` }}
                      className={`w-[1.5px] rounded-full ${
                        i === 5 ? 'bg-[#fa4f43] shadow-[0_0_6px_#fa4f43]' : 'bg-white/40'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Wireframe Holographic Knowledge Core */}
          <div className="col-span-5 flex items-center justify-center">
            <svg viewBox="0 0 140 140" fill="none" className="w-32 h-32">
              <circle cx="70" cy="70" r="56" stroke="#c7cece" strokeOpacity="0.25" strokeDasharray="3 3" />
              <circle cx="70" cy="70" r="42" stroke="#fff8ed" strokeOpacity="0.45" />
              <ellipse cx="70" cy="70" rx="42" ry="18" stroke="#c7cece" strokeOpacity="0.55" />
              <ellipse cx="70" cy="70" rx="42" ry="30" stroke="#c7cece" strokeOpacity="0.3" />
              <ellipse cx="70" cy="70" rx="18" ry="42" stroke="#c7cece" strokeOpacity="0.45" />
              <motion.ellipse
                cx="70"
                cy="70"
                rx="48"
                ry="14"
                stroke="#e1b3aa"
                strokeWidth="1.2"
                animate={{ rotate: 360 }}
                transition={{ duration: 22, repeat: Infinity, ease: 'linear' }}
                style={{ transformOrigin: '70px 70px' }}
              />
              <circle cx="70" cy="70" r="5.5" fill="#fa4f43" />
              <circle cx="70" cy="70" r="10" stroke="#fa4f43" strokeOpacity="0.45" />
            </svg>
          </div>
        </div>
      </div>

      {/* Floating Frosted Glass Telemetry Pill Below Card */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="liquid-pill glass-control rounded-full px-4 py-2 text-xs flex items-center gap-2.5">
          <span className="exuvia-diamond" />
          <span className="text-[#fff8ed] font-medium">Afternoon · Optical Study</span>
        </div>
        <div className="liquid-pill glass-control rounded-full px-4 py-2 text-xs text-[#c5b9b8] font-mono">
          REF // PG-CITATIONS
        </div>
      </div>
    </motion.div>
  );
}

export function ProgramIllustration() {
  return (
    <div className="liquid-glass glass-control rounded-[28px] p-6 sm:p-8 max-w-[460px] mx-auto space-y-5">
      <div className="flex items-center justify-between border-b border-white/12 pb-3">
        <span className="exuvia-label text-[#c5b9b8]">LEARNING TELEMETRY</span>
        <span className="exuvia-label text-[#fa4f43]">PLATE 02</span>
      </div>
      <svg viewBox="0 0 380 210" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full">
        <rect x="8" y="12" width="364" height="186" rx="18" fill="#111314" fillOpacity="0.55" stroke="rgba(255,255,255,0.16)" />
        <line x1="28" y1="158" x2="352" y2="158" stroke="rgba(255,255,255,0.12)" strokeDasharray="3 3" />
        <line x1="28" y1="112" x2="352" y2="112" stroke="rgba(255,255,255,0.10)" strokeDasharray="3 3" />
        <line x1="28" y1="66" x2="352" y2="66" stroke="rgba(255,255,255,0.10)" strokeDasharray="3 3" />
        <polyline
          points="36,148 98,118 160,132 228,74 294,88 344,44"
          stroke="#e1b3aa"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="98" cy="118" r="4.5" fill="#fff8ed" />
        <circle cx="228" cy="74" r="5" fill="#fa4f43" />
        <circle cx="344" cy="44" r="5" fill="#c7cece" />
      </svg>
      <div className="grid grid-cols-3 gap-3 text-center pt-1">
        {[
          { k: 'NOTES', v: 'INDEXED' },
          { k: 'COURSES', v: 'VERIFIED' },
          { k: 'RECALL', v: 'ACTIVE' },
        ].map((item) => (
          <div key={item.k} className="rounded-xl border border-white/10 bg-white/[0.04] py-2 px-2">
            <div className="exuvia-label !text-[9px] text-[#c5b9b8]">{item.k}</div>
            <div className="text-xs font-medium text-[#fff8ed] mt-0.5">{item.v}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function CourseCardGraphic({ variant = 'tutor' }) {
  if (variant === 'courses') {
    return (
      <svg viewBox="0 0 150 100" fill="none" className="w-28 h-20">
        <rect x="26" y="18" width="98" height="64" rx="12" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.28)" />
        <path d="M42 64L64 44L84 54L108 32" stroke="#e1b3aa" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="108" cy="32" r="4" fill="#fa4f43" />
      </svg>
    );
  }
  if (variant === 'books') {
    return (
      <svg viewBox="0 0 150 100" fill="none" className="w-28 h-20">
        <circle cx="78" cy="50" r="32" stroke="rgba(255,255,255,0.25)" strokeDasharray="3 3" />
        <circle cx="78" cy="50" r="22" fill="rgba(255,255,255,0.05)" stroke="#c7cece" />
        <path d="M78 50V28A22 22 0 0 1 100 50H78Z" fill="#e1b3aa" fillOpacity="0.65" />
        <circle cx="78" cy="50" r="3.5" fill="#fa4f43" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 150 100" fill="none" className="w-28 h-20">
      <circle cx="78" cy="50" r="30" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.32)" />
      <path d="M78 32V50L93 58" stroke="#c7cece" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="78" cy="50" r="4" fill="#fa4f43" />
    </svg>
  );
}

export function BannerMockupIllustration() {
  return (
    <div className="exuvia-hud-card glass-control rounded-[24px] p-6 max-w-[330px] mx-auto space-y-4">
      <div className="flex items-center justify-between border-b border-white/15 pb-3">
        <span className="exuvia-label text-[#fff8ed]">SPECIMEN · PROFILE</span>
        <span className="exuvia-diamond" />
      </div>
      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-full liquid-pill-ice flex items-center justify-center font-display font-semibold text-sm">
            AI
          </div>
          <div className="space-y-1 flex-1">
            <div className="h-2.5 w-32 rounded-full bg-white/80" />
            <div className="h-2 w-20 rounded-full bg-[#c5b9b8]/50" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2.5 pt-2">
          <div className="rounded-xl border border-white/15 bg-white/[0.04] p-3">
            <div className="exuvia-label !text-[9px] text-[#c5b9b8]">STREAK</div>
            <div className="text-lg font-display text-[#fff8ed] mt-1">14 DAYS</div>
          </div>
          <div className="rounded-xl border border-white/15 bg-white/[0.04] p-3">
            <div className="exuvia-label !text-[9px] text-[#c5b9b8]">ACCURACY</div>
            <div className="text-lg font-display text-[#fa4f43] mt-1">94%</div>
          </div>
        </div>
      </div>
    </div>
  );
}
