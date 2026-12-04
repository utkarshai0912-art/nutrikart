import React from 'react';

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'lime' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}) {
  const base =
    'inline-flex items-center justify-center gap-2 font-semibold tracking-tight transition-[transform,background-color,border-color,box-shadow,color] duration-150 ease-out active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111315] focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer';
  const variants = {
    primary: 'bg-[#111315] text-white hover:bg-[#1A1D21] shadow-xs',
    secondary: 'bg-white text-[#111315] border border-black/15 hover:border-[#111315] hover:bg-[#F6F7F5]',
    lime: 'bg-[#C6F36B] text-[#111315] hover:bg-[#b8e858] shadow-xs',
    ghost: 'bg-transparent text-[#111315] hover:bg-[#F6F7F5]',
    danger: 'bg-red-600 text-white hover:bg-red-700',
  };
  const sizes = {
    sm: 'text-xs px-3.5 py-2 rounded-lg min-h-[36px]',
    md: 'text-sm px-4 py-2.5 rounded-xl min-h-[42px]',
    lg: 'text-sm px-6 py-3.5 rounded-xl min-h-[48px]',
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
  tone?: 'neutral' | 'lime' | 'dark' | 'success' | 'warning' | 'danger';
  className?: string;
  children: React.ReactNode;
}) {
  const tones = {
    neutral: 'bg-[#F6F7F5] text-[#111315] border border-black/10',
    lime: 'bg-[#C6F36B] text-[#111315]',
    dark: 'bg-[#111315] text-white',
    success: 'bg-emerald-50 text-emerald-800 border border-emerald-200',
    warning: 'bg-amber-50 text-amber-800 border border-amber-200',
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
