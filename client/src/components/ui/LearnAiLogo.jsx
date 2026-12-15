import { motion } from 'framer-motion';

export function LearnAiLogo({ showSubtitle = false, compact = false }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none group">
      <motion.svg
        whileHover={{ rotate: 18, scale: 1.07 }}
        transition={{ type: 'spring', stiffness: 320, damping: 20 }}
        viewBox="0 0 38 38"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={compact ? 'w-8 h-8' : 'w-9 h-9'}
      >
        <circle cx="19" cy="19" r="15" stroke="#fff8ed" strokeOpacity="0.28" strokeWidth="1" strokeDasharray="3 2.5" />
        <circle cx="19" cy="19" r="3.4" fill="#fa4f43" />
        <circle cx="19" cy="8.5" r="2.7" fill="#fff8ed" />
        <circle cx="28" cy="13.5" r="2.5" fill="#c7cece" />
        <circle cx="28" cy="24.5" r="2.7" fill="#e1b3aa" />
        <circle cx="19" cy="29.5" r="2.5" fill="#c7cece" />
        <circle cx="10" cy="24.5" r="2.5" fill="#fff8ed" fillOpacity="0.7" />
        <circle cx="10" cy="13.5" r="2.8" fill="#fff8ed" />
      </motion.svg>

      <div className="leading-tight">
        <div
          className={`font-display font-medium tracking-[-0.03em] flex items-center gap-1.5 text-[#fcfcfa] ${
            compact ? 'text-lg' : 'text-xl'
          }`}
        >
          <span>LEARN</span>
          <span className="liquid-pill-ice px-2 py-0.5 rounded-full text-[11px] font-semibold tracking-[0.08em]">
            AI
          </span>
        </div>
        {showSubtitle && (
          <div className="exuvia-label !text-[9px] text-[#c5b9b8] mt-0.5">
            FIELD STUDY OS
          </div>
        )}
      </div>
    </div>
  );
}
