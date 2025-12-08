import React, { useState } from 'react';

interface StreakBadgeProps {
  streak: number;
  showLabel?: boolean;
}

const StreakBadge: React.FC<StreakBadgeProps> = ({ streak, showLabel = true }) => {
  const [showTooltip, setShowTooltip] = useState(false);

  return (
    <div className="relative inline-block">
      <div
        className="flex flex-col items-center justify-center px-4 py-3 rounded-lg bg-gradient-to-br from-gray-900 to-black border border-yellow-500/30 shadow-lg hover:border-yellow-500/50 transition-all cursor-pointer"
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
      >
        <div className="flex items-center gap-2">
          <span className="text-2xl">🔥</span>
          <span className="text-3xl font-bold bg-gradient-to-r from-yellow-400 to-orange-500 bg-clip-text text-transparent">
            {streak}
          </span>
        </div>
        {showLabel && (
          <span className="text-xs font-semibold text-yellow-500/80 mt-1 tracking-wider">
            DAY STREAK
          </span>
        )}
      </div>

      {/* Tooltip */}
      {showTooltip && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-gray-900 text-white text-xs rounded-lg shadow-xl border border-white/10 whitespace-nowrap z-50">
          Streak é o número de dias consecutivos que você esteve ativo
          <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-1 w-2 h-2 bg-gray-900 border-r border-b border-white/10 rotate-45"></div>
        </div>
      )}
    </div>
  );
};

export default StreakBadge;
