'use client';
import { useState, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, ArrowRight } from 'lucide-react';

const DEFAULT_ITEMS = [
  { id: '1', title: 'Dashboard', section: 'Workspace', icon: <ArrowRight size={15} />, action: () => {} },
];

export const CommandSearch = ({ items = DEFAULT_ITEMS, placeholder = 'Jump to...', className = '' }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      const timeout = setTimeout(() => {
        inputRef.current?.focus();
      }, 80);
      return () => clearTimeout(timeout);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      } else if (
        e.key.toLowerCase() === 'f' &&
        !isOpen &&
        !e.metaKey &&
        !e.ctrlKey &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        e.preventDefault();
        setIsOpen(true);
      }
      if (e.key === 'Escape' && isOpen) {
        e.preventDefault();
        e.stopPropagation();
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen]);

  const filteredItems = useMemo(() => {
    return items.filter(
      (item) =>
        item.title.toLowerCase().includes(query.toLowerCase()) ||
        item.section.toLowerCase().includes(query.toLowerCase())
    );
  }, [query, items]);

  useEffect(() => {
    requestAnimationFrame(() => setActiveIndex(0));
  }, [query]);

  const sections = useMemo(() => {
    const groups = {};
    filteredItems.forEach((item) => {
      if (!groups[item.section]) groups[item.section] = [];
      groups[item.section].push(item);
    });

    return Object.entries(groups).map(([name, groupItems]) => ({
      name,
      items: groupItems,
    }));
  }, [filteredItems]);

  const handleKeyDown = (e) => {
    if (!filteredItems.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % filteredItems.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + filteredItems.length) % filteredItems.length);
    } else if (e.key === 'Enter') {
      const selectedItem = filteredItems[activeIndex];
      if (selectedItem) {
        selectedItem.action();
        setIsOpen(false);
        setQuery('');
      }
    }
  };

  const sharedTransition = {
    type: 'tween',
    ease: 'easeOut',
    duration: 0.16,
  };

  return (
    <>
      <AnimatePresence mode="popLayout">
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-[#0c050be0] backdrop-blur-sm"
            onClick={() => setIsOpen(false)}
          />
        )}
      </AnimatePresence>

      <div className={`relative z-50 h-10 w-full ${className}`}>
        <AnimatePresence mode="popLayout">
          {!isOpen ? (
            <motion.button
              type="button"
              key="trigger"
              layoutId="command-pallete"
              onClick={() => setIsOpen(true)}
              className="group flex h-10 w-full items-center justify-between gap-2 overflow-hidden rounded-full liquid-pill glass-control px-4 py-2 text-[#c5b9b8] hover:text-[#fff8ed] cursor-pointer"
              transition={sharedTransition}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Search size={15} className="text-[#e1b3aa] shrink-0" />
                <span className="text-xs font-medium truncate">{placeholder}</span>
              </span>
              <kbd className="rounded border border-white/18 bg-white/[0.06] px-1.5 py-0.5 text-[10px] font-mono text-[#c5b9b8]">
                Ctrl K
              </kbd>
            </motion.button>
          ) : (
            <motion.div
              layoutId="command-pallete"
              transition={sharedTransition}
              className="fixed top-20 left-1/2 -translate-x-1/2 z-50 flex max-h-[70vh] w-[min(92vw,440px)] flex-col overflow-hidden rounded-3xl liquid-glass-strong glass-control"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center border-b border-white/12 px-4 py-3.5">
                <Search size={17} className="mr-3 text-[#e1b3aa] shrink-0" strokeWidth={2.2} />
                <input
                  ref={inputRef}
                  type="text"
                  placeholder={placeholder}
                  className="w-full bg-transparent text-sm font-medium text-[#fff8ed] placeholder:text-[#c5b9b8]/55 outline-none"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={handleKeyDown}
                />
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="ml-2 rounded border border-white/18 bg-white/[0.06] px-1.5 py-0.5 text-[10px] font-mono text-[#c5b9b8]"
                >
                  Esc
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-2">
                {filteredItems.length === 0 ? (
                  <div className="py-10 text-center text-xs text-[#c5b9b8]">
                    No results found for &quot;{query}&quot;
                  </div>
                ) : (
                  <div className="space-y-3 py-1">
                    {sections.map((section) => (
                      <div key={section.name} className="space-y-1">
                        <h3 className="px-3 py-1 exuvia-label !text-[10px] text-[#c5b9b8]">
                          {section.name}
                        </h3>
                        <div className="space-y-0.5">
                          {section.items.map((item) => {
                            const globalIndex = filteredItems.findIndex((fi) => fi.id === item.id);
                            const isActive = globalIndex === activeIndex;

                            return (
                              <button
                                key={item.id}
                                type="button"
                                className={`group flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer ${
                                  isActive
                                    ? 'liquid-pill-ice text-[#10181e]'
                                    : 'text-[#c5b9b8] hover:bg-white/[0.06] hover:text-[#fff8ed]'
                                }`}
                                onMouseEnter={() => setActiveIndex(globalIndex)}
                                onClick={() => {
                                  item.action();
                                  setIsOpen(false);
                                  setQuery('');
                                }}
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <span className={isActive ? 'text-[#fa4f43]' : 'text-[#e1b3aa]'}>
                                    {item.icon}
                                  </span>
                                  <span className="text-xs font-medium truncate">{item.title}</span>
                                </div>

                                {item.shortcut && (
                                  <kbd
                                    className={`rounded border px-1.5 py-0.5 text-[10px] font-mono ${
                                      isActive
                                        ? 'border-[#10181e]/20 bg-black/5 text-[#10181e]'
                                        : 'border-white/15 bg-white/[0.04] text-[#c5b9b8]'
                                    }`}
                                  >
                                    {item.shortcut}
                                  </kbd>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
};
