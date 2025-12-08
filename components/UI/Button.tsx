import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  glow?: boolean;
}

const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  glow = false,
  className = '',
  ...props
}) => {
  const baseStyles = `
    relative overflow-hidden rounded-xl font-semibold
    transition-all duration-300 ease-out
    focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[#09090B]
    disabled:opacity-50 disabled:cursor-not-allowed
    transform hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98]
  `;

  const variants = {
    primary: `
      bg-gradient-to-r from-purple-500 via-blue-500 to-cyan-500
      text-white shadow-lg shadow-purple-500/25
      hover:shadow-xl hover:shadow-purple-500/40
      focus:ring-purple-500
      before:absolute before:inset-0
      before:bg-gradient-to-r before:from-blue-500 before:via-cyan-500 before:to-purple-500
      before:opacity-0 before:transition-opacity before:duration-300
      hover:before:opacity-100
    `,
    secondary: `
      bg-white/5 text-gray-300
      border border-white/10
      hover:bg-white/10 hover:text-white hover:border-white/20
      focus:ring-purple-500
    `,
    ghost: `
      bg-transparent text-gray-400
      hover:bg-white/5 hover:text-white
      focus:ring-purple-500
    `,
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-5 py-2.5 text-base',
    lg: 'px-7 py-3.5 text-lg',
  };

  const glowStyles = glow ? 'animate-pulse-glow' : '';

  return (
    <button
      className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${glowStyles} ${className}`}
      disabled={isLoading || props.disabled}
      {...props}
    >
      {isLoading ? (
        <div className="flex items-center justify-center">
          <div className="w-5 h-5 rounded-full animate-spin border-2 border-white/20 border-t-white" />
        </div>
      ) : (
        <span className="relative z-10 flex items-center justify-center gap-2">
          {children}
        </span>
      )}
    </button>
  );
};

export default Button;
