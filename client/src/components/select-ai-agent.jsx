'use client';
import React, { useState } from 'react';
import { motion, AnimatePresence, LayoutGroup } from 'motion/react';
import { ArrowRight, ChevronUp, ChevronDown, BookMarked, GraduationCap, Sparkles } from 'lucide-react';

const DEFAULT_AGENTS = [
  {
    id: 'citation',
    name: 'Notes Citation Tutor',
    icon: <BookMarked className="w-5 h-5" />,
  },
  {
    id: 'course',
    name: 'Course Simplifier',
    icon: <GraduationCap className="w-5 h-5" />,
  },
  {
    id: 'hinglish',
    name: 'Hinglish Coach',
    icon: <Sparkles className="w-5 h-5" />,
  },
];

export const SelectAIAgent = ({
  agents = DEFAULT_AGENTS,
  modes = ['Uploaded Notes', 'Web Search'],
  placeholder = 'Ask your Personal AI Tutor anything...',
  onSendMessage,
  className = '',
}) => {
  const [selectedAgent, setSelectedAgent] = useState(agents[0]);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [modeIdx, setModeIdx] = useState(0);

  const currentMode = modes[modeIdx % modes.length];

  const handleSubmit = (e) => {
    e?.preventDefault?.();
    if (!message.trim()) return;
    onSendMessage?.(message.trim(), selectedAgent.id, currentMode);
    setMessage('');
  };

  return (
    <div className={`flex w-full flex-col items-center justify-center antialiased select-none ${className}`}>
      <div className="relative z-20 w-full">
        <LayoutGroup>
          <AnimatePresence>
            {isMenuOpen && (
              <motion.div
                initial={{ opacity: 0, y: 10, filter: 'blur(8px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: 16, filter: 'blur(8px)' }}
                transition={{ type: 'spring', stiffness: 400, damping: 30, mass: 0.8 }}
                className="absolute -top-14 left-0 z-30 flex w-fit origin-bottom-left gap-1.5 rounded-full liquid-glass-strong p-1.5"
              >
                {agents.map((agent) => (
                  <button
                    key={agent.id}
                    type="button"
                    title={agent.name}
                    onClick={() => {
                      setSelectedAgent(agent);
                      setIsMenuOpen(false);
                    }}
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-all active:scale-95 cursor-pointer ${
                      selectedAgent.id === agent.id
                        ? 'liquid-pill-ice text-[#10181e]'
                        : 'text-[#c5b9b8] hover:bg-white/10 hover:text-[#fff8ed]'
                    }`}
                  >
                    {agent.icon}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          <motion.form
            layout
            onSubmit={handleSubmit}
            className="rounded-[24px] liquid-glass-strong glass-control p-4 sm:p-5 transition-all"
          >
            <div className="flex items-start gap-3">
              <motion.button
                type="button"
                layoutId={`agent-${selectedAgent.id}`}
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                title={`Switch Tutor Mode (${selectedAgent.name})`}
                className="mt-0.5 flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-white/[0.08] border border-white/15 text-[#e1b3aa] hover:border-white/40"
              >
                {selectedAgent.icon}
              </motion.button>

              <div className="flex-1">
                <div className="exuvia-label !text-[9px] text-[#e1b3aa] mb-1">
                  {selectedAgent.name}
                </div>
                <input
                  type="text"
                  placeholder={placeholder}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full border-none bg-transparent text-sm sm:text-base font-medium text-[#fff8ed] outline-none placeholder:text-[#c5b9b8]/55"
                />
              </div>
            </div>

            <div className="mt-4 flex w-full items-center justify-between gap-2">
              <motion.button
                type="button"
                onClick={() => setModeIdx((i) => i + 1)}
                className="flex items-center gap-2 overflow-hidden rounded-full liquid-pill px-4 py-1.5 text-xs font-medium text-[#fff8ed] cursor-pointer"
              >
                <div className="relative h-4 overflow-hidden">
                  <AnimatedText
                    text={currentMode}
                    className="text-xs font-medium whitespace-nowrap text-[#fff8ed]"
                  />
                </div>
                <div className="flex flex-col -space-y-1 text-[#c5b9b8]">
                  <ChevronUp size={11} strokeWidth={2.5} />
                  <ChevronDown size={11} strokeWidth={2.5} />
                </div>
              </motion.button>

              <button
                type="submit"
                title="Ask AI Tutor"
                className="flex h-9 w-9 items-center justify-center rounded-full liquid-btn-primary text-[#10181e] cursor-pointer"
              >
                <ArrowRight size={17} strokeWidth={2.4} />
              </button>
            </div>
          </motion.form>
        </LayoutGroup>
      </div>
    </div>
  );
};

function AnimatedText({ text, className, delayStep = 0.012 }) {
  const chars = text.split('');
  return (
    <span className={className} style={{ display: 'inline-flex' }}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={text} style={{ display: 'inline-flex' }}>
          {chars.map((char, i) => (
            <motion.span
              key={i}
              initial={{ y: 8, opacity: 0, filter: 'blur(2px)' }}
              animate={{ y: 0, opacity: 1, filter: 'blur(0px)' }}
              exit={{ y: -8, opacity: 0, filter: 'blur(2px)' }}
              transition={{ type: 'spring', stiffness: 260, damping: 18, delay: i * delayStep }}
              style={{ display: 'inline-block', whiteSpace: char === ' ' ? 'pre' : undefined }}
            >
              {char}
            </motion.span>
          ))}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
