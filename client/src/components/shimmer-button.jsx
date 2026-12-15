import { cn } from '@/lib/utils';

export function ShimmerButton({
  children,
  variant = 'ice',
  className,
  ...props
}) {
  return (
    <button
      className={cn(
        'relative overflow-hidden rounded-full font-semibold transition-all duration-300 group glass-control inline-flex items-center justify-center gap-2',
        variant === 'ice'
          ? 'liquid-btn-primary px-6 py-3'
          : 'circle-btn-teal px-6 py-3',
        className
      )}
      {...props}
    >
      <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
      <div
        className={cn(
          'pointer-events-none absolute inset-0 -translate-x-full',
          'bg-gradient-to-r from-transparent via-white/35 to-transparent',
          'group-hover:translate-x-full transition-transform duration-700'
        )}
      />
    </button>
  );
}
