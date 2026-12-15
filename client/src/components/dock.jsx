'use client';
import React, { useState } from 'react';
import { motion } from 'motion/react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  AddSquareIcon,
  MessageNotification01Icon,
  NoteIcon,
  Search01Icon,
  Settings01Icon,
} from '@hugeicons/core-free-icons';
import { cn } from '@/lib/utils';

const DEFAULT_DOCK_ITEMS = [
  { id: 1, label: 'Search', Icon: () => <HugeiconsIcon icon={Search01Icon} size={20} /> },
  { id: 2, label: 'Notes', Icon: () => <HugeiconsIcon icon={NoteIcon} size={20} /> },
  { id: 3, label: 'Create', Icon: () => <HugeiconsIcon icon={AddSquareIcon} size={20} /> },
  { id: 4, label: 'Chat', Icon: () => <HugeiconsIcon icon={MessageNotification01Icon} size={20} /> },
  { id: 5, label: 'Settings', Icon: () => <HugeiconsIcon icon={Settings01Icon} size={20} /> },
];

const dockSpring = {
  stiffness: 300,
  damping: 22,
  mass: 0.7,
};

export const Dock = ({ items, activeId, onSelect, className = '' }) => {
  const dockItems = items ?? DEFAULT_DOCK_ITEMS;
  const [internalSelected, setInternalSelected] = useState(null);
  const [animateSelected, setAnimateSelected] = useState(null);
  const selected = activeId !== undefined ? activeId : internalSelected;

  const handleClick = (item) => {
    setInternalSelected(item.id);
    setAnimateSelected(item.id);
    onSelect?.(item);
    item.onClick?.();
    setTimeout(() => {
      setAnimateSelected(null);
    }, 200);
  };

  return (
    <div className={cn('flex flex-col items-center justify-center', className)}>
      <motion.div
        layout
        transition={dockSpring}
        className="relative flex items-end gap-2.5 rounded-full liquid-glass-strong glass-control px-3.5 py-2"
      >
        {dockItems.map((item) => {
          const isSelected = selected === item.id;
          return (
            <motion.button
              key={item.id}
              type="button"
              title={item.label}
              onClick={() => handleClick(item)}
              style={{ transformOrigin: 'bottom' }}
              initial={{ scale: 1 }}
              whileHover={{ y: -5, scale: 1.15 }}
              animate={{
                scale: animateSelected === item.id ? 1.25 : 1,
                y: animateSelected === item.id ? -6 : 0,
              }}
              transition={{
                type: 'spring',
                stiffness: 520,
                damping: 18,
              }}
              className="relative group cursor-pointer"
            >
              <div
                className={cn(
                  'rounded-full p-2.5 transition-colors border',
                  isSelected
                    ? 'liquid-pill-ice border-white'
                    : 'bg-white/[0.06] border-white/15 text-[#c5b9b8] hover:text-[#fff8ed] hover:bg-white/[0.12]'
                )}
              >
                <item.Icon className="w-4 h-4" />
              </div>

              {isSelected && (
                <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-[#fa4f43] shadow-[0_0_8px_#fa4f43]" />
              )}
            </motion.button>
          );
        })}
      </motion.div>
    </div>
  );
};
