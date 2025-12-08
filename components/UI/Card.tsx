import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  variant?: 'default' | 'elevated' | 'bordered' | 'glass' | 'gradient';
  onClick?: () => void;
  hover?: boolean;
  animate?: boolean;
}

const Card: React.FC<CardProps> = ({
  children,
  className = '',
  variant = 'default',
  onClick,
  hover = true,
  animate = false,
}) => {
  const baseStyles = `
    rounded-2xl p-5 text-white
    transition-all duration-300 ease-out
  `;

  const variants = {
    default: 'bg-[#18181B] border border-white/5',
    elevated: 'bg-[#1F1F23] shadow-xl shadow-black/20 border border-white/5',
    bordered: 'bg-[#18181B] border border-white/10',
    glass: `
      bg-[#18181B]/70 backdrop-blur-xl
      border border-white/10
    `,
    gradient: `
      bg-[#18181B] relative
      before:absolute before:inset-0 before:rounded-2xl before:p-[1px]
      before:bg-gradient-to-br before:from-purple-500 before:via-blue-500 before:to-cyan-500
      before:opacity-50 before:transition-opacity before:duration-300
      before:-z-10
      hover:before:opacity-100
    `,
  };

  const hoverStyles = hover ? `
    hover:border-white/15
    hover:-translate-y-1
    hover:shadow-2xl hover:shadow-black/30
    cursor-pointer
  ` : '';

  const animateStyles = animate ? 'animate-fade-in' : '';

  return (
    <div
      className={`${baseStyles} ${variants[variant]} ${hoverStyles} ${animateStyles} ${className}`}
      onClick={onClick}
    >
      {children}
    </div>
  );
};

export default Card;
