'use client';
import React, { useState } from 'react';
import { motion, MotionConfig } from 'motion/react';
import { ChevronDown, Send, Layers } from 'lucide-react';
import useMeasure from 'react-use-measure';

const springTransition = {
  type: 'spring',
  stiffness: 520,
  damping: 46,
  mass: 1,
};

const DEFAULT_ITEMS = [
  {
    id: 1,
    title: 'Page-Cited AI Tutoring',
    icon: <Layers className="size-4 text-[#e1b3aa]" />,
    content: 'Upload PDFs or textbooks and get answers pinned to exact page numbers.',
  },
  {
    id: 2,
    title: 'University Verification',
    icon: <Send className="size-4 text-[#fa4f43]" />,
    content: 'Generated courses benchmarked against MIT, Stanford & IIT/NPTEL syllabi.',
  },
];

const AccordionItem = ({ item, setOpenId, index, total, openIndex }) => {
  const [ref, bounds] = useMeasure();
  const isOpen = index === openIndex;
  const isFirst = index === 0;
  const isLast = index === total - 1;
  const isBeforeOpen = index === openIndex - 1;
  const isAfterOpen = index === openIndex + 1;
  const isAlone = (isAfterOpen && isLast) || (isBeforeOpen && isFirst);

  const BORDER_WIDTH = '1px';
  const borderTopWidth = isFirst || isAfterOpen || isOpen ? BORDER_WIDTH : '0px';
  const borderBottomWidth = isLast || isBeforeOpen || isOpen ? BORDER_WIDTH : '0px';

  let tl = 0, tr = 0, bl = 0, br = 0;
  if (isOpen || isAlone) {
    tl = tr = bl = br = 20;
  } else if (isBeforeOpen) {
    bl = br = 20;
  } else if (isAfterOpen) {
    tl = tr = 20;
  } else if (isFirst) {
    tl = tr = 20;
  } else if (isLast) {
    bl = br = 20;
  }

  return (
    <MotionConfig transition={springTransition}>
      <motion.li layout>
        <motion.div
          animate={{
            borderTopLeftRadius: tl,
            borderTopRightRadius: tr,
            borderBottomLeftRadius: bl,
            borderBottomRightRadius: br,
          }}
          className="overflow-hidden border-solid border-white/15 bg-white/[0.04] backdrop-blur-md will-change-transform"
          style={{
            borderTopWidth,
            borderBottomWidth,
            borderLeftWidth: BORDER_WIDTH,
            borderRightWidth: BORDER_WIDTH,
            borderStyle: 'solid',
            marginBlock: isOpen ? '10px' : '0px',
          }}
        >
          <button
            type="button"
            onClick={() => setOpenId(isOpen ? null : item.id)}
            className="flex w-full cursor-pointer items-center justify-between px-4 py-3.5 text-left hover:bg-white/[0.03]"
          >
            <div className="flex items-center gap-3 min-w-0">
              {item.icon}
              <span className="text-sm sm:text-base font-display font-medium text-[#fff8ed] truncate">
                {item.title}
              </span>
            </div>

            <motion.div animate={{ rotate: isOpen ? 180 : 0 }} className="shrink-0 ml-2">
              <ChevronDown className="size-4 text-[#c5b9b8]" />
            </motion.div>
          </button>

          <motion.div
            initial={false}
            animate={{
              height: isOpen ? bounds.height : 0,
              opacity: isOpen ? 1 : 0,
            }}
            className="overflow-hidden will-change-transform"
          >
            <div ref={ref}>
              <div className="px-4 pb-4 text-xs sm:text-sm text-[#c5b9b8] leading-relaxed">
                {item.content}
              </div>
            </div>
          </motion.div>
        </motion.div>
      </motion.li>
    </MotionConfig>
  );
};

export const AccordionApp = ({ items, defaultOpenId = null, className = '' }) => {
  const defaultItems = items ?? DEFAULT_ITEMS;
  const [openId, setOpenId] = useState(defaultOpenId);
  const openIndex = defaultItems.findIndex((item) => item.id === openId);

  return (
    <div className={`w-full ${className}`}>
      <ul className="w-full space-y-0">
        {defaultItems.map((item, index) => (
          <AccordionItem
            key={item.id}
            item={item}
            setOpenId={setOpenId}
            index={index}
            total={defaultItems.length}
            openIndex={openIndex}
          />
        ))}
      </ul>
    </div>
  );
};

export default AccordionApp;
