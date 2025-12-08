import React, { useState } from 'react';

interface RightSidebarProps {
  onViewChange?: (view: string) => void;
}

const RightSidebar: React.FC<RightSidebarProps> = ({ onViewChange }) => {
  const [hoveredIcon, setHoveredIcon] = useState<string | null>(null);
  const [showCalendar, setShowCalendar] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);

  const getCurrentDate = () => {
    return new Date().getDate();
  };

  const handleIconClick = (iconId: string) => {
    switch (iconId) {
      case 'calendar':
        setShowCalendar(true);
        break;
      case 'clipboard':
        alert('Copiar em breve');
        break;
      case 'settings':
        alert('Configurações em breve');
        break;
      case 'search':
        setShowSearch(true);
        break;
      case 'attachments':
        alert('Anexos em breve');
        break;
      case 'keyboard':
        setShowShortcuts(true);
        break;
      case 'chat':
        onViewChange?.('chat');
        break;
    }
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
        onClick={() => handleIconClick(icon.id)}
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
    <>
      {/* Calendar Modal */}
      {showCalendar && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={() => setShowCalendar(false)}>
          <div className="bg-[#1A1A1D] border border-gray-700 rounded-lg p-6 max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-white">Calendário</h2>
              <button onClick={() => setShowCalendar(false)} className="text-gray-400 hover:text-white">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="text-gray-300">
              <div className="mb-4">
                <h3 className="text-lg font-semibold mb-2">
                  {new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
                </h3>
              </div>
              <div className="grid grid-cols-7 gap-2 text-center">
                {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(day => (
                  <div key={day} className="text-xs font-semibold text-gray-500">{day}</div>
                ))}
                {Array.from({ length: new Date(new Date().getFullYear(), new Date().getMonth(), 1).getDay() }).map((_, i) => (
                  <div key={`empty-${i}`} className="p-2"></div>
                ))}
                {Array.from({ length: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate() }).map((_, i) => (
                  <div
                    key={i + 1}
                    className={`p-2 rounded ${i + 1 === new Date().getDate() ? 'bg-blue-500 text-white' : 'hover:bg-gray-700'}`}
                  >
                    {i + 1}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Search Modal */}
      {showSearch && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={() => setShowSearch(false)}>
          <div className="bg-[#1A1A1D] border border-gray-700 rounded-lg p-6 max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-white">Pesquisar</h2>
              <button onClick={() => setShowSearch(false)} className="text-gray-400 hover:text-white">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div>
              <input
                type="text"
                placeholder="Digite para pesquisar..."
                className="w-full bg-[#09090B] border border-gray-700 rounded-lg px-4 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
                autoFocus
              />
              <div className="mt-4 text-gray-400 text-sm">
                <p>Pesquise por:</p>
                <ul className="mt-2 space-y-1">
                  <li>• Tarefas</li>
                  <li>• Notas</li>
                  <li>• Projetos</li>
                  <li>• Ideias</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Shortcuts Modal */}
      {showShortcuts && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={() => setShowShortcuts(false)}>
          <div className="bg-[#1A1A1D] border border-gray-700 rounded-lg p-6 max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-white">Atalhos de Teclado</h2>
              <button onClick={() => setShowShortcuts(false)} className="text-gray-400 hover:text-white">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="space-y-3 text-gray-300">
              <div className="flex justify-between items-center">
                <span>Nova Tarefa</span>
                <kbd className="px-2 py-1 bg-gray-700 rounded text-xs">Ctrl + N</kbd>
              </div>
              <div className="flex justify-between items-center">
                <span>Pesquisar</span>
                <kbd className="px-2 py-1 bg-gray-700 rounded text-xs">Ctrl + K</kbd>
              </div>
              <div className="flex justify-between items-center">
                <span>Abrir Chat</span>
                <kbd className="px-2 py-1 bg-gray-700 rounded text-xs">Ctrl + /</kbd>
              </div>
              <div className="flex justify-between items-center">
                <span>Calendário</span>
                <kbd className="px-2 py-1 bg-gray-700 rounded text-xs">Ctrl + C</kbd>
              </div>
              <div className="flex justify-between items-center">
                <span>Salvar</span>
                <kbd className="px-2 py-1 bg-gray-700 rounded text-xs">Ctrl + S</kbd>
              </div>
              <div className="flex justify-between items-center">
                <span>Fechar Modal</span>
                <kbd className="px-2 py-1 bg-gray-700 rounded text-xs">Esc</kbd>
              </div>
            </div>
          </div>
        </div>
      )}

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
    </>
  );
};

export default RightSidebar;
