'use client';
import { useState } from 'react';
import { motion } from 'motion/react';
import { BiSolidPieChartAlt2 } from 'react-icons/bi';
import { FaInbox, FaLandmark } from 'react-icons/fa';

const DEFAULT_TABS = [
  { id: 'accounts', label: 'Accounts', icon: <FaLandmark size={16} /> },
  { id: 'deposits', label: 'Deposits', icon: <FaInbox size={16} /> },
  { id: 'funds', label: 'Funds', icon: <BiSolidPieChartAlt2 size={16} /> },
];

export const FluidTabs = ({
  tabs = DEFAULT_TABS,
  active: controlledActive,
  defaultActive = tabs[0]?.id,
  onChange,
  layoutId = 'watermelon-fluid-pill',
  className = '',
}) => {
  const [internalActive, setInternalActive] = useState(defaultActive);
  const active = controlledActive !== undefined ? controlledActive : internalActive;

  const handleChange = (id) => {
    setInternalActive(id);
    onChange?.(id);
  };

  return (
    <div
      className={`relative inline-flex flex-wrap items-center gap-1 rounded-full liquid-pill glass-control p-1.5 ${className}`}
    >
      {tabs.map((tab) => {
        const isActive = active === tab.id;

        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => handleChange(tab.id)}
            className="group relative rounded-full px-3.5 py-2 outline-none sm:px-4 cursor-pointer"
          >
            {isActive && (
              <motion.div
                layoutId={layoutId}
                transition={{
                  type: 'spring',
                  stiffness: 320,
                  damping: 26,
                  mass: 0.8,
                }}
                className="absolute inset-0 rounded-full liquid-pill-ice"
              />
            )}

            <motion.div
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className={`relative z-10 flex items-center gap-2 transition-colors duration-200 ${
                isActive
                  ? 'font-semibold text-[#10181e]'
                  : 'font-medium text-[#c5b9b8] group-hover:text-[#fff8ed]'
              }`}
            >
              {tab.icon && (
                <motion.div
                  animate={{ scale: isActive ? 1.05 : 1 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 16 }}
                  className={`flex shrink-0 items-center justify-center ${
                    isActive ? 'text-[#fa4f43]' : ''
                  }`}
                >
                  {tab.icon}
                </motion.div>
              )}

              <span className="text-xs tracking-wide whitespace-nowrap sm:text-[13px]">
                {tab.label}
              </span>
            </motion.div>
          </button>
        );
      })}
    </div>
  );
};
