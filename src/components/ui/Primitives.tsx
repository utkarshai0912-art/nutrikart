import React from 'react';

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'lime' | 'emerald' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}) {
  const base =
    'nk-btn inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold tracking-tight focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16C75A] focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer';
  const variants = {
    primary: 'bg-[#0C8A3E] text-white hover:bg-[#064E2B]',
    emerald: 'bg-[#0C8A3E] text-white hover:bg-[#064E2B]',
    secondary:
      'bg-white text-[#050807] border border-black/15 hover:border-[#064E2B] hover:bg-[#F5F7F5]',
    lime: 'bg-[#39F06A] text-[#050807] hover:bg-[#2be05c] font-bold',
    ghost: 'bg-transparent text-[#050807] hover:bg-[#F5F7F5]',
    danger: 'bg-red-600 text-white hover:bg-red-700',
  };
  const sizes = {
    sm: 'text-xs px-3.5 py-2 rounded-lg min-h-[38px]',
    md: 'text-sm px-4.5 py-2.5 rounded-xl min-h-[44px]',
    lg: 'text-sm px-6 py-3.5 rounded-full min-h-[48px]',
  };

  return (
    <button className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...props}>
      {children}
    </button>
  );
}

export function Badge({
  tone = 'neutral',
  className = '',
  children,
}: {
  tone?: 'neutral' | 'lime' | 'dark' | 'emerald' | 'success' | 'warning' | 'danger';
  className?: string;
  children: React.ReactNode;
}) {
  const tones = {
    neutral: 'bg-[#F5F7F5] text-[#050807] border border-black/10',
    lime: 'bg-[#39F06A] text-[#050807]',
    emerald: 'bg-[#0C8A3E] text-white',
    dark: 'bg-[#050807] text-white',
    success: 'bg-emerald-50 text-emerald-900 border border-emerald-200',
    warning: 'bg-amber-50 text-amber-900 border border-amber-200',
    danger: 'bg-red-50 text-red-700 border border-red-200',
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-bold tracking-tight tabular-nums ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse bg-neutral-200/80 rounded-xl ${className}`} />;
}
