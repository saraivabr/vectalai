import React, { useState } from 'react';

const RightSidebar: React.FC = () => {
  const [hoveredIcon, setHoveredIcon] = useState<string | null>(null);

  const getCurrentDate = () => {
    return new Date().getDate();
  };

  const topIcons = [
    {
      name: 'Calendário',
      id: 'calendar',
      badge: getCurrentDate().toString(),
      path: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z'
    },
    {
      name: 'Copiar',
      id: 'clipboard',
      path: 'M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3'
    },
    {
      name: 'Configurações',
      id: 'settings',
      path: 'M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z'
    },
  ];

  const middleIcons = [
    {
      name: 'Pesquisar',
      id: 'search',
      path: 'M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z'
    },
  ];

  const bottomIcons = [
    {
      name: 'Anexos',
      id: 'attachments',
      path: 'M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13'
    },
    {
      name: 'Atalhos de Teclado',
      id: 'keyboard',
      path: 'M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4'
    },
    {
      name: 'Chat',
      id: 'chat',
      path: 'M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z'
    },
  ];

  const renderIcon = (icon: any) => (
    <div key={icon.id} className="relative group mb-3">
      <button
        className="w-9 h-9 flex items-center justify-center text-gray-400 hover:text-white transition-colors duration-200 relative"
        onMouseEnter={() => setHoveredIcon(icon.id)}
        onMouseLeave={() => setHoveredIcon(null)}
      >
        {icon.badge ? (
          <div className="relative">
            <svg
              className="w-5 h-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d={icon.path} />
            </svg>
            <div className="absolute -top-1 -right-1 bg-blue-500 text-white text-[10px] font-bold rounded px-1 min-w-[16px] h-4 flex items-center justify-center">
              {icon.badge}
            </div>
          </div>
        ) : (
          <svg
            className="w-5 h-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d={icon.path} />
          </svg>
        )}
      </button>

      {hoveredIcon === icon.id && (
        <div className="absolute left-[-8px] top-1/2 -translate-y-1/2 -translate-x-full px-2 py-1 bg-gray-800 text-white text-xs rounded whitespace-nowrap pointer-events-none z-50">
          {icon.name}
          <div className="absolute right-[-4px] top-1/2 -translate-y-1/2 w-0 h-0 border-t-4 border-t-transparent border-b-4 border-b-transparent border-l-4 border-l-gray-800"></div>
        </div>
      )}
    </div>
  );

  return (
    <div className="w-[50px] h-full bg-[#09090B] flex flex-col items-center pt-6 border-l border-gray-800">
      {/* Top Icons */}
      {topIcons.map(renderIcon)}

      {/* First Separator */}
      <div className="w-6 h-px bg-gray-700 my-2"></div>

      {/* Search Icon */}
      {middleIcons.map(renderIcon)}

      {/* Second Separator */}
      <div className="w-6 h-px bg-gray-700 my-2"></div>

      {/* Bottom Icons */}
      {bottomIcons.map(renderIcon)}

      {/* Spacer to push version to bottom */}
      <div className="flex-1"></div>

      {/* Version Indicator */}
      <div className="mb-4 text-gray-500 text-[10px] font-medium">
        v86
      </div>
    </div>
  );
};

export default RightSidebar;
