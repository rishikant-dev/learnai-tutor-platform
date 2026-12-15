import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles } from 'lucide-react';

export const MorphingButton = ({
  buttonText = 'Start With Email',
  placeholder = 'Enter your email...',
  onSubmit,
  className = '',
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [email, setEmail] = useState('');
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsExpanded(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (isExpanded && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isExpanded]);

  const handleToggle = (e) => {
    if (!isExpanded) {
      e.stopPropagation();
      setIsExpanded(true);
    } else if (email.trim()) {
      onSubmit?.(email.trim());
      setIsExpanded(false);
      setEmail('');
    }
  };

  const springConfig = {
    type: 'spring',
    stiffness: 240,
    damping: 20,
    mass: 1.05,
  };

  return (
    <div className={`flex items-center ${className}`}>
      <motion.div
        ref={containerRef}
        layout
        transition={springConfig}
        style={{ borderRadius: 999 }}
        className={`relative flex items-center overflow-hidden liquid-pill glass-control ${
          isExpanded ? 'w-full max-w-md p-1.5' : 'w-auto p-1'
        }`}
      >
        <AnimatePresence mode="popLayout">
          {isExpanded && (
            <motion.div
              key="input-container"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
              transition={springConfig}
              className="flex flex-1 items-center px-4"
            >
              <motion.input
                ref={inputRef}
                layout
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={placeholder}
                className="w-full bg-transparent text-sm font-medium text-[#fff8ed] placeholder:text-[#c5b9b8]/65 outline-none"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && email.trim()) {
                    onSubmit?.(email.trim());
                    setIsExpanded(false);
                    setEmail('');
                  }
                }}
              />
            </motion.div>
          )}
        </AnimatePresence>

        <motion.button
          type="button"
          layout
          onClick={handleToggle}
          transition={springConfig}
          className="relative flex items-center justify-center gap-2 rounded-full liquid-btn-primary px-6 py-2.5 text-xs uppercase tracking-[0.1em] whitespace-nowrap cursor-pointer"
        >
          <AnimatePresence mode="popLayout" initial={false}>
            {!isExpanded && (
              <motion.span
                key="spark-icon"
                layout
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0 }}
                transition={springConfig}
              >
                <Sparkles className="h-3.5 w-3.5 text-[#fa4f43]" />
              </motion.span>
            )}
          </AnimatePresence>

          <motion.span layout="position">
            {isExpanded ? 'Submit' : buttonText}
          </motion.span>
        </motion.button>
      </motion.div>
    </div>
  );
};
