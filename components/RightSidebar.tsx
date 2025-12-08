import React, { useState } from 'react';

const RightSidebar: React.FC = () => {
  const [hoveredIcon, setHoveredIcon] = useState<string | null>(null);

  const icons = [
    {
      name: 'Google Calendar',
      id: 'calendar',
      path: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z'
    },
    {
      name: 'Notes',
      id: 'notes',
      path: 'M19 3H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V5a2 2 0 00-2-2zm-7 14H8m8-4H8m8-4H8'
    },
    {
      name: 'Workflows',
      id: 'workflows',
      path: 'M15 3v4m0 4v5m0 4v1M6 9h2.5a3.5 3.5 0 010 7H6m9-7h2.5a3.5 3.5 0 110 7H15'
    },
  ];

  return (
    <div className="w-[50px] h-full bg-[#09090B] flex flex-col items-center pt-6 border-l border-gray-800">
      {/* Top Icons */}
      {icons.map((icon) => (
        <div key={icon.id} className="relative group mb-3">
          <button
            className="w-9 h-9 flex items-center justify-center text-gray-400 hover:text-white transition-colors duration-200"
            onMouseEnter={() => setHoveredIcon(icon.id)}
            onMouseLeave={() => setHoveredIcon(null)}
          >
            <svg
              className="w-5 h-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d={icon.path} />
            </svg>
          </button>

          {/* Tooltip */}
          {hoveredIcon === icon.id && (
            <div className="absolute left-[-8px] top-1/2 -translate-y-1/2 -translate-x-full px-2 py-1 bg-gray-800 text-white text-xs rounded whitespace-nowrap pointer-events-none">
              {icon.name}
              <div className="absolute right-[-4px] top-1/2 -translate-y-1/2 w-0 h-0 border-t-4 border-t-transparent border-b-4 border-b-transparent border-l-4 border-l-gray-800"></div>
            </div>
          )}
        </div>
      ))}

      {/* Separator */}
      <div className="w-6 h-px bg-gray-700 my-2"></div>

      {/* Search Icon */}
      <div className="relative group">
        <button
          className="w-9 h-9 flex items-center justify-center text-gray-400 hover:text-white transition-colors duration-200"
          onMouseEnter={() => setHoveredIcon('search')}
          onMouseLeave={() => setHoveredIcon(null)}
        >
          <svg
            className="w-5 h-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </button>

        {/* Tooltip */}
        {hoveredIcon === 'search' && (
          <div className="absolute left-[-8px] top-1/2 -translate-y-1/2 -translate-x-full px-2 py-1 bg-gray-800 text-white text-xs rounded whitespace-nowrap pointer-events-none">
            Search
            <div className="absolute right-[-4px] top-1/2 -translate-y-1/2 w-0 h-0 border-t-4 border-t-transparent border-b-4 border-b-transparent border-l-4 border-l-gray-800"></div>
          </div>
        )}
      </div>
    </div>
  );
};

export default RightSidebar;
