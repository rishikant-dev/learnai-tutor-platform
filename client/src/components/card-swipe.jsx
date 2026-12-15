'use client';
import React, { useState, useEffect } from 'react';
import { motion, useMotionValue, useTransform } from 'motion/react';
import { Sparkles, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';

const DEFAULT_CARDS = [
  {
    id: 1,
    tag: 'AI TUTOR',
    title: 'Exact Page Citations',
    description: 'Upload PDFs or lecture notes and trace every answer back to its exact page.',
    actionLabel: 'Open Tutor',
    icon: <Sparkles className="w-7 h-7 text-[#fa4f43]" />,
  },
];

const ITEM_WIDTH = 310;
const GAP = 16;
const CONTAINER_WIDTH = ITEM_WIDTH + GAP;
const DRAG_BUFFER = 50;
const VELOCITY_THRESHOLD = 450;

const SPRING_OPTIONS = {
  type: 'spring',
  stiffness: 330,
  damping: 30,
};

const CarouselCard = ({ item, index, x, itemCount }) => {
  const nextIndex = Math.min(index + 1, itemCount - 1);
  const prevIndex = Math.max(index - 1, 0);

  const range = [
    (-100 * (index + 1) * CONTAINER_WIDTH) / 100,
    (-100 * index * CONTAINER_WIDTH) / 100,
    (-100 * (index - 1) * CONTAINER_WIDTH) / 100,
  ];
  const outputRange = [nextIndex ? 50 : 50, 0, prevIndex ? -50 : -50];
  const rotateY = useTransform(x, range, outputRange, { clamp: false });

  return (
    <motion.div
      style={{
        width: ITEM_WIDTH,
        minHeight: 310,
        rotateY,
        flexShrink: 0,
      }}
      transition={SPRING_OPTIONS}
      className="flex cursor-grab flex-col justify-between items-start rounded-[28px] exuvia-hud-card glass-control p-7 active:cursor-grabbing"
    >
      <div className="space-y-4 w-full">
        <div className="flex items-center justify-between w-full">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/20 bg-white/[0.06]">
            {item.icon}
          </div>
          {item.tag && (
            <span className="exuvia-label !text-[10px] text-[#e1b3aa] flex items-center gap-1.5">
              <span className="exuvia-diamond" />
              {item.tag}
            </span>
          )}
        </div>

        <h3 className="text-xl font-display font-medium text-[#fcfcfa] leading-snug">
          {item.title}
        </h3>

        <p className="text-xs sm:text-sm text-[#c5b9b8] leading-relaxed">
          {item.description}
        </p>
      </div>

      {item.actionLabel && (
        <motion.button
          type="button"
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => item.onAction?.()}
          className="mt-5 liquid-btn-primary px-5 py-2.5 rounded-full text-xs uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
        >
          <span>{item.actionLabel}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </motion.button>
      )}
    </motion.div>
  );
};

export const CardSwipe = ({ items = DEFAULT_CARDS, className = '' }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [mounted, setMounted] = useState(false);
  const x = useMotionValue(0);

  useEffect(() => {
    requestAnimationFrame(() => setMounted(true));
  }, []);

  if (!mounted || !items?.length) return null;

  const handleDragEnd = (_, info) => {
    const offset = info.offset.x;
    const velocity = info.velocity.x;

    if (offset < -DRAG_BUFFER || velocity < -VELOCITY_THRESHOLD) {
      setCurrentIndex((prev) => Math.min(prev + 1, items.length - 1));
    } else if (offset > DRAG_BUFFER || velocity > VELOCITY_THRESHOLD) {
      setCurrentIndex((prev) => Math.max(prev - 1, 0));
    }
  };

  const leftConstraint = -((ITEM_WIDTH + GAP) * Math.max(0, items.length - 1));

  return (
    <div className={cn('flex flex-col items-center justify-center', className)}>
      <div className="relative overflow-hidden py-2" style={{ width: ITEM_WIDTH }}>
        <motion.div
          className="flex"
          drag="x"
          dragConstraints={{ left: leftConstraint, right: 0 }}
          style={{
            gap: GAP,
            perspective: 1000,
            perspectiveOrigin: currentIndex * ITEM_WIDTH + ITEM_WIDTH / 2,
            x,
          }}
          onDragEnd={handleDragEnd}
          animate={{ x: -(currentIndex * CONTAINER_WIDTH) }}
          transition={SPRING_OPTIONS}
        >
          {items.map((item, index) => (
            <CarouselCard
              key={item.id}
              item={item}
              index={index}
              x={x}
              itemCount={items.length}
            />
          ))}
        </motion.div>
      </div>

      {items.length > 1 && (
        <div className="mt-4 flex gap-2.5">
          {items.map((_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Card ${i + 1}`}
              className={cn(
                'h-2 rounded-full transition-all duration-200 cursor-pointer',
                currentIndex === i ? 'w-6 bg-[#fa4f43]' : 'w-2 bg-white/25 hover:bg-white/45'
              )}
              onClick={() => setCurrentIndex(i)}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default CardSwipe;
