import React from 'react';

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'dark' | 'emerald' | 'lime' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}) {
  const base =
    'nk-btn inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold tracking-tight focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1E604A] focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer';
  const variants = {
    primary: 'bg-[#1E604A] text-white hover:bg-[#164837]',
    emerald: 'bg-[#1E604A] text-white hover:bg-[#164837]',
    lime: 'bg-[#1E604A] text-white hover:bg-[#164837]',
    dark: 'bg-[#111111] text-white hover:bg-[#2A2A2A]',
    secondary:
      'bg-white text-[#111111] border border-[#E5E5E5] hover:border-[#1E604A] hover:text-[#1E604A] hover:bg-[#F7F7F7]',
    ghost: 'bg-transparent text-[#111111] hover:bg-[#F7F7F7]',
    danger: 'bg-[#111111] text-white hover:bg-neutral-800',
  };
  const sizes = {
    sm: 'text-xs px-3.5 py-2 rounded-lg min-h-[38px]',
    md: 'text-sm px-5 py-2.5 rounded-lg min-h-[44px]',
    lg: 'text-sm px-6 py-3 rounded-lg min-h-[48px]',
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
  tone?: 'neutral' | 'green' | 'lime' | 'dark' | 'emerald' | 'success' | 'warning' | 'danger';
  className?: string;
  children: React.ReactNode;
}) {
  const tones = {
    neutral: 'bg-[#F7F7F7] text-[#111111] border border-[#E5E5E5]',
    green: 'bg-[#1E604A] text-white',
    emerald: 'bg-[#1E604A] text-white',
    lime: 'bg-[#EAF4F0] text-[#1E604A] border border-[#1E604A]/20',
    dark: 'bg-[#111111] text-white',
    success: 'bg-[#EAF4F0] text-[#1E604A] border border-[#1E604A]/20',
    warning: 'bg-[#F7F7F7] text-[#111111] border border-[#111111]/20',
    danger: 'bg-[#111111] text-white',
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded text-[11px] font-bold tracking-tight tabular-nums ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse bg-[#EBEBEB] rounded-lg ${className}`} />;
}
