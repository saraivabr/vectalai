import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { useRefresh } from '../contexts/RefreshContext';
import { auth } from '../utils/firebase';
import { signOut } from 'firebase/auth';
import SettingsModal from './modals/SettingsModal';
import StatsModal from './StatsModal';

interface SidebarProps {
  currentView?: string;
  onViewChange?: (view: any) => void;
}

const Sidebar: React.FC<SidebarProps> = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showStatsModal, setShowStatsModal] = useState(false);
  const router = useRouter();
  const { refreshKey } = useRefresh();

  // User data
  const user = auth.currentUser;
  const userName = user?.displayName || user?.email?.split('@')[0] || 'Usuário';
  const userPhotoURL = user?.photoURL || null;

  // Get user initials
  const getInitials = (name: string) => {
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.push('/auth');
    } catch (error) {
      console.error('Erro ao fazer logout:', error);
    }
  };

  // Load collapsed state from localStorage on mount
  useEffect(() => {
    const savedCollapsed = localStorage.getItem('escreve-sidebar-collapsed');
    if (savedCollapsed !== null) {
      setCollapsed(savedCollapsed === 'true');
    }
  }, []);

  // Close profile menu on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (showProfileMenu && !target.closest('.profile-menu-container')) {
        setShowProfileMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showProfileMenu]);

  // Save collapsed state to localStorage when it changes
  const toggleCollapsed = () => {
    const newCollapsed = !collapsed;
    setCollapsed(newCollapsed);
    localStorage.setItem('escreve-sidebar-collapsed', String(newCollapsed));
  };

  // Helper to determine active state
  const isActive = (path: string) => {
    if (path === '/agent' && (router.pathname === '/agent' || router.pathname === '/')) return true;
    return router.pathname === path;
  };

  const menuItems = [
    { label: 'Conversas', icon: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>, path: '/agent' },
    { label: 'Tarefas', icon: <path d="M9 11l3 3L22 4"></path>, path: '/tasks', customIcon: <><rect x="3" y="5" width="6" height="6" rx="1"></rect><path d="m3 17 2 2 4-4"></path><path d="M13 6h8"></path><path d="M13 12h8"></path><path d="M13 18h8"></path></> },
    { label: 'Ideias', icon: <path d="M12 2a7 7 0 0 1 7 7c0 2.38-1.19 4.47-3 5.74V17a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2v-2.26C6.19 13.47 5 11.38 5 9a7 7 0 0 1 7-7z"></path>, path: '/ideas' },
    { label: 'Workflows', icon: <path d="M22 12h-4l-3 9L9 3l-3 9H2"></path>, path: '/workflows' },
    { label: 'Projetos', icon: <path d="M20 7h-9"></path>, path: '/projects', customIcon: <><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"></path><path d="M2 10h20"></path></> },
    { label: 'Hábitos', icon: <circle cx="12" cy="12" r="10"></circle>, path: '/habits', customIcon: <><circle cx="12" cy="12" r="10"></circle><circle cx="12" cy="12" r="6"></circle><circle cx="12" cy="12" r="2"></circle></> },
    { label: 'Lembretes', icon: <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"></path>, path: '/reminders', customIcon: <><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"></path><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"></path></> },
    { label: 'Memórias', icon: <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"></path>, path: '/memories' },
    { label: 'Equipes', icon: <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path>, path: '/teams', customIcon: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M22 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></> },
  ];

  if (collapsed) {
    return (
      <div className="flex flex-col h-[100dvh] bg-black border-r border-white/5 w-[56px] transition-all duration-200">
        {/* Logo/Expand Button */}
        <div className="flex items-center justify-center h-14">
          <button
            onClick={toggleCollapsed}
            className="p-2 rounded-md hover:bg-white/5 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-500">
              <rect width="18" height="18" x="3" y="3" rx="2"></rect>
              <path d="M9 3v18"></path>
            </svg>
          </button>
        </div>

        {/* Navigation Icons */}
        <div className="px-2 pt-1 space-y-0.5">
          {menuItems.map((item) => (
            <div key={item.path} className="group relative">
              <button
                onClick={() => router.push(item.path)}
                className={`w-full flex items-center justify-center p-2 rounded-md transition-colors relative ${
                  isActive(item.path)
                    ? 'text-white bg-white/5'
                    : 'text-gray-500 hover:text-white hover:bg-white/5'
                }`}
              >
                {isActive(item.path) && (
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-4 bg-white rounded-r-full" />
                )}
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  {item.customIcon || item.icon}
                </svg>
              </button>
              <div className="absolute left-full ml-2 top-1/2 -translate-y-1/2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity whitespace-nowrap z-50">
                {item.label}
              </div>
            </div>
          ))}

          {/* Stats Button */}
          <div className="group relative">
            <button
              onClick={() => setShowStatsModal(true)}
              className="w-full flex items-center justify-center p-2 rounded-md transition-colors text-gray-500 hover:text-white hover:bg-white/5"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M13 17V9"></path>
                <path d="M18 17V5"></path>
                <path d="M3 3v16a2 2 0 0 0 2 2h16"></path>
                <path d="M8 17v-3"></path>
              </svg>
            </button>
            <div className="absolute left-full ml-2 top-1/2 -translate-y-1/2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity whitespace-nowrap z-50">
              Estatísticas
            </div>
          </div>
        </div>

        {/* Spacer */}
        <div className="flex-1" />

        {/* User Avatar at Bottom */}
        <div className="border-t border-white/5">
          <div className="group relative">
            <button
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              className="flex items-center justify-center w-full p-3 hover:bg-white/5 transition-colors"
            >
              {userPhotoURL ? (
                <img
                  src={userPhotoURL}
                  alt={userName}
                  className="w-8 h-8 rounded-full object-cover"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center text-white text-xs font-medium">
                  {getInitials(userName)}
                </div>
              )}
            </button>
            <div className="absolute left-full ml-2 bottom-3 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity whitespace-nowrap z-50">
              {userName}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[100dvh] bg-black border-r border-white/5 w-[240px] transition-all duration-200">
      {/* Header */}
      <div className="flex items-center h-14 px-4 justify-between">
        <h1 className="text-white text-sm font-medium">Vectal</h1>
        <button
          onClick={toggleCollapsed}
          className="p-1.5 rounded-md hover:bg-white/5 transition-colors"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-500">
            <rect width="18" height="18" x="3" y="3" rx="2"></rect>
            <path d="M9 3v18"></path>
          </svg>
        </button>
      </div>

      {/* Navigation */}
      <div className="px-3 pt-2 space-y-0.5">
        {menuItems.map((item) => (
          <button
            key={item.path}
            onClick={() => router.push(item.path)}
            className={`w-full flex items-center gap-3 text-sm px-3 py-2 rounded-md transition-colors relative ${
              isActive(item.path)
                ? 'text-white bg-white/5'
                : 'text-gray-500 hover:text-white hover:bg-white/5'
            }`}
          >
            {isActive(item.path) && (
              <div className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-4 bg-white rounded-r-full" />
            )}
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              {item.customIcon || item.icon}
            </svg>
            <span>{item.label}</span>
          </button>
        ))}

        <button
          onClick={() => setShowStatsModal(true)}
          className="w-full flex items-center gap-3 text-sm px-3 py-2 rounded-md transition-colors text-gray-500 hover:text-white hover:bg-white/5"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M13 17V9"></path>
            <path d="M18 17V5"></path>
            <path d="M3 3v16a2 2 0 0 0 2 2h16"></path>
            <path d="M8 17v-3"></path>
          </svg>
          <span>Estatísticas</span>
        </button>
      </div>

      {/* Spacer */}
      <div className="flex-1" />

      {/* User Profile Footer */}
      <div className="border-t border-white/5 relative profile-menu-container">
        <button
          onClick={() => setShowProfileMenu(!showProfileMenu)}
          className="flex items-center w-full px-3 py-3 hover:bg-white/5 transition-colors gap-3"
        >
          {userPhotoURL ? (
            <img
              src={userPhotoURL}
              alt={userName}
              className="w-8 h-8 rounded-full object-cover flex-shrink-0"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center text-white text-xs font-medium flex-shrink-0">
              {getInitials(userName)}
            </div>
          )}
          <span className="text-sm text-white truncate flex-1 text-left">{userName}</span>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={`text-gray-500 transition-transform flex-shrink-0 ${showProfileMenu ? 'rotate-180' : ''}`}
          >
            <path d="m6 9 6 6 6-6"></path>
          </svg>
        </button>

        {/* Profile Dropdown Menu */}
        {showProfileMenu && (
          <div className="absolute bottom-full left-2 right-2 mb-2 bg-[#0A0A0A] border border-white/10 rounded-lg shadow-2xl overflow-hidden z-50">
            <button
              onClick={() => {
                setShowSettingsModal(true);
                setShowProfileMenu(false);
              }}
              className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-gray-400 hover:text-white hover:bg-white/5 transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"></path>
                <circle cx="12" cy="12" r="3"></circle>
              </svg>
              Configurações
            </button>

            <div className="border-t border-white/5"></div>

            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                <polyline points="16 17 21 12 16 7"></polyline>
                <line x1="21" y1="12" x2="9" y2="12"></line>
              </svg>
              Sair
            </button>
          </div>
        )}
      </div>

      {/* Settings Modal */}
      <SettingsModal isOpen={showSettingsModal} onClose={() => setShowSettingsModal(false)} />

      {/* Stats Modal */}
      <StatsModal isOpen={showStatsModal} onClose={() => setShowStatsModal(false)} />
    </div>
  );
};

export default Sidebar;
