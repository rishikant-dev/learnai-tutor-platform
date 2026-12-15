'use client';
import { motion, AnimatePresence } from 'motion/react';
import { useState, useEffect } from 'react';

export const LabeledProgressIndicator = ({
  labels = ['Initializing...', 'Analyzing sources...', 'Building response...'],
  progress = '68%',
  intervalMs = 2000,
  className = '',
}) => {
  const [labelIndex, setLabelIndex] = useState(0);

  useEffect(() => {
    if (!labels?.length) return;
    const interval = setInterval(() => {
      setLabelIndex((prev) => (prev + 1) % labels.length);
    }, intervalMs);

    return () => clearInterval(interval);
  }, [labels.length, intervalMs]);

  return (
    <div className={`flex flex-col items-center gap-4 ${className}`}>
      <div className="relative flex w-full items-center justify-center perspective-[800px] transform-3d min-h-[34px]">
        <AnimatePresence mode="popLayout">
          <motion.span
            key={labelIndex}
            initial={{
              opacity: 0,
              y: 10,
              scale: 1.15,
              filter: 'blur(4px)',
              rotateX: -45,
            }}
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
              filter: 'blur(0px)',
              rotateX: 0,
            }}
            exit={{
              opacity: 0,
              y: -8,
              filter: 'blur(4px)',
              rotateX: 45,
              scale: 0.94,
            }}
            transition={{
              type: 'spring',
              stiffness: 420,
              damping: 36,
            }}
            className="flex w-full items-center justify-center text-center text-sm sm:text-base font-display font-medium text-[#fff8ed] will-change-transform transform-3d"
          >
            {labels[labelIndex]}
          </motion.span>
        </AnimatePresence>
      </div>

      <div className="h-2.5 w-full max-w-[340px] overflow-hidden rounded-full border border-white/15 bg-white/[0.06] shadow-inner">
        <motion.div
          initial={{ width: '0%' }}
          animate={{ width: progress }}
          transition={{ duration: 1, ease: 'easeOut' }}
          className="relative h-full overflow-hidden rounded-full bg-gradient-to-r from-[#c7cece] via-[#e1b3aa] to-[#fa4f43]"
        >
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: '200%' }}
            transition={{
              duration: intervalMs / 1000,
              repeat: Infinity,
              ease: 'linear',
            }}
            className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/55 to-transparent"
          />
        </motion.div>
      </div>
    </div>
  );
};
