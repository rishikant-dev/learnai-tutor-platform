'use client';
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, Sparkles, SlidersHorizontal } from 'lucide-react';

export const ContextualAIBar = ({
  defaultExpanded = false,
  placeholder = 'Ask AI...',
  tools = [],
  leftIcon,
  sparkleIcon,
  value: controlledValue,
  onChange,
  onSubmit,
  className = '',
}) => {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const [internalVal, setInternalVal] = useState('');
  const val = controlledValue !== undefined ? controlledValue : internalVal;

  const setVal = (next) => {
    setInternalVal(next);
    onChange?.(next);
  };

  const handleSubmit = (e) => {
    e?.preventDefault?.();
    if (!val.trim()) return;
    onSubmit?.(val.trim());
    if (controlledValue === undefined) setInternalVal('');
  };

  const spring = {
    type: 'spring',
    stiffness: 240,
    damping: 20,
    mass: 1,
  };

  return (
    <motion.div
      layout
      transition={spring}
      className={`relative flex w-full items-center justify-between overflow-hidden rounded-full liquid-pill glass-control p-1.5 ${className}`}
    >
      <motion.div
        layout
        className="flex shrink-0 items-center gap-1 rounded-full bg-white/[0.08] p-1 border border-white/12"
      >
        <motion.button
          type="button"
          onClick={() => setIsExpanded(false)}
          whileTap={{ scale: 0.92 }}
          className="relative rounded-full p-2 outline-none cursor-pointer"
          title="Quick Actions"
        >
          {!isExpanded && (
            <motion.div
              layoutId="ctx-bar-pill"
              transition={spring}
              className="absolute inset-0 rounded-full liquid-pill-ice"
            />
          )}
          <div className={`relative z-10 ${!isExpanded ? 'text-[#10181e]' : 'text-[#c5b9b8]'}`}>
            {leftIcon || <SlidersHorizontal className="w-4 h-4" />}
          </div>
        </motion.button>

        <motion.button
          type="button"
          onClick={() => setIsExpanded(true)}
          whileTap={{ scale: 0.92 }}
          className="relative rounded-full p-2 outline-none cursor-pointer"
          title="Ask AI"
        >
          {isExpanded && (
            <motion.div
              layoutId="ctx-bar-pill"
              transition={spring}
              className="absolute inset-0 rounded-full liquid-pill-ice"
            />
          )}
          <div className={`relative z-10 ${isExpanded ? 'text-[#fa4f43]' : 'text-[#c5b9b8]'}`}>
            {sparkleIcon || <Sparkles className="w-4 h-4" />}
          </div>
        </motion.button>
      </motion.div>

      <AnimatePresence mode="popLayout" initial={false}>
        {!isExpanded ? (
          <motion.div
            key="tools"
            initial={{ opacity: 0, filter: 'blur(4px)', x: 18 }}
            animate={{ opacity: 1, filter: 'blur(0px)', x: 0 }}
            exit={{ opacity: 0, filter: 'blur(4px)', x: 24 }}
            transition={spring}
            className="flex flex-1 items-center justify-end gap-2 px-3 overflow-x-auto"
          >
            {tools.map((tool, index) => (
              <ToolIcon key={index} onClick={() => tool.onClick?.()} title={tool.label}>
                {tool.icon || tool}
              </ToolIcon>
            ))}
          </motion.div>
        ) : (
          <motion.form
            key="input"
            onSubmit={handleSubmit}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={spring}
            className="flex flex-1 items-center gap-2 pl-3"
          >
            <input
              autoFocus
              type="text"
              value={val}
              onChange={(e) => setVal(e.target.value)}
              placeholder={placeholder}
              className="w-full flex-1 border-none bg-transparent text-sm text-[#fff8ed] placeholder:text-[#c5b9b8]/65 outline-none"
            />

            <motion.button
              type="submit"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.92 }}
              transition={spring}
              className="shrink-0 rounded-full liquid-btn-primary p-2 text-[#10181e] cursor-pointer"
            >
              <ArrowRight size={17} strokeWidth={2.4} />
            </motion.button>
          </motion.form>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

const ToolIcon = ({ children, onClick, title }) => (
  <motion.button
    type="button"
    title={title}
    onClick={onClick}
    whileHover={{ scale: 1.05 }}
    whileTap={{ scale: 0.92 }}
    transition={{ type: 'spring', stiffness: 300, damping: 24 }}
    className="cursor-pointer px-2.5 py-1.5 rounded-full text-xs font-medium text-[#fff8ed]/90 hover:bg-white/10 inline-flex items-center gap-1.5 whitespace-nowrap"
  >
    {children}
  </motion.button>
);
