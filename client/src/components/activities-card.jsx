'use client';
import { useState } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'motion/react';
import { ChevronUpIcon } from 'lucide-react';

const ActivityItem = ({ icon, title, desc, time, onClick }) => {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      onClick={onClick}
      className="flex cursor-pointer items-center gap-3 px-4 py-3 transition-colors hover:bg-white/[0.06] sm:gap-4 sm:px-5"
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/[0.06] text-[#e1b3aa] sm:h-11 sm:w-11">
        {icon}
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-[#fff8ed]">
          {title}
        </p>
        <p className="truncate text-xs text-[#c5b9b8]">
          {desc}
        </p>
      </div>

      <span className="text-[11px] font-mono whitespace-nowrap text-[#c5b9b8]">
        {time}
      </span>
    </motion.div>
  );
};

export const ActivitiesCard = ({
  headerIcon,
  title,
  subtitle,
  activities = [],
  defaultOpen = true,
  className = '',
}) => {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <MotionConfig transition={{ type: 'spring', bounce: 0, duration: 0.5 }}>
      <motion.div
        layout
        className={`w-full overflow-hidden rounded-[24px] liquid-glass glass-control ${className}`}
      >
        <motion.button
          type="button"
          onClick={() => setOpen(!open)}
          className="flex w-full items-center justify-between gap-3 px-5 py-4 transition-colors cursor-pointer"
        >
          <div className="flex min-w-0 flex-1 items-center gap-3.5 text-left">
            <motion.div
              animate={{ scale: open ? 0.92 : 1 }}
              className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/[0.08] text-[#e1b3aa]"
            >
              {headerIcon}
            </motion.div>

            <div className="flex min-w-0 flex-1 flex-col justify-center">
              <motion.p layout className="truncate text-lg font-display font-medium text-[#fcfcfa]">
                {title}
              </motion.p>
              <AnimatePresence mode="popLayout" initial={false}>
                {!open && (
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="truncate text-xs text-[#c5b9b8]"
                  >
                    {subtitle}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
          </div>

          <motion.div
            animate={{ rotate: open ? 180 : 0 }}
            className="flex size-7 shrink-0 items-center justify-center rounded-full liquid-pill text-[#fff8ed]"
          >
            <ChevronUpIcon className="size-4" />
          </motion.div>
        </motion.button>

        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="border-t border-white/12"
            >
              <div className="py-1.5 divide-y divide-white/8">
                {activities.length ? (
                  activities.map((item, i) => (
                    <ActivityItem key={i} {...item} />
                  ))
                ) : (
                  <div className="px-5 py-8 text-center text-sm text-[#c5b9b8]">
                    Start chatting with the AI Tutor, reading a book, or taking a quiz to record activity.
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </MotionConfig>
  );
};
