import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { getProjects, Project } from '../utils/storage';
import { useRefresh } from '../contexts/RefreshContext';
import { auth } from '../utils/firebase';
import { signOut } from 'firebase/auth';
import SettingsModal from './modals/SettingsModal';
import StatsModal from './StatsModal';

interface Chat {
  id: string;
  title: string;
  createdAt: string;
}

interface SidebarProps {
  currentView?: 'chat' | 'tasks' | 'notes' | 'memories';
  onViewChange?: (view: 'chat' | 'tasks' | 'notes' | 'memories') => void;
}

const Sidebar: React.FC<SidebarProps> = ({ currentView = 'chat', onViewChange = () => {} }) => {
  const [collapsed, setCollapsed] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeSection, setActiveSection] = useState<'tasks' | 'stats' | 'habits' | 'memories'>('tasks');
  const [showNewProjectModal, setShowNewProjectModal] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showStatsModal, setShowStatsModal] = useState(false);
  const router = useRouter();
  const { refreshKey } = useRefresh();

  // User data
  const user = auth.currentUser;
  const userEmail = user?.email || '';
  const userName = user?.displayName || userEmail.split('@')[0] || 'Usuário';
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

  useEffect(() => {
    async function fetchData() {
      const projectsData = await getProjects();
      setProjects(projectsData as Project[]);

      // Load chats from localStorage
      const savedChats = localStorage.getItem('escreve-chats');
      if (savedChats) {
        setChats(JSON.parse(savedChats));
      }
    }
    fetchData();
  }, [refreshKey]);

  const projectColors = [
    'rgb(255, 255, 255)', // Inbox - white
    'rgb(59, 130, 246)',  // Blue
    'rgb(34, 197, 94)',   // Green
    'rgb(168, 85, 247)',  // Purple
    'rgb(239, 68, 68)',   // Red
    'rgb(234, 179, 8)',   // Yellow
    'rgb(236, 72, 153)',  // Pink
  ];

  const getProjectColor = (index: number) => projectColors[index % projectColors.length];

  const groupChatsByDate = (chats: Chat[]) => {
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    return {
      last7Days: chats.filter(c => new Date(c.createdAt) >= sevenDaysAgo),
      last30Days: chats.filter(c => new Date(c.createdAt) < sevenDaysAgo && new Date(c.createdAt) >= thirtyDaysAgo),
      older: chats.filter(c => new Date(c.createdAt) < thirtyDaysAgo),
    };
  };

  const groupedChats = groupChatsByDate(chats);

  if (collapsed) {
    return (
      <div className="flex flex-col h-[100dvh] bg-[#09090B] border-r border-white/10 w-[60px] transition-all duration-200">
        {/* Header - Logo Icon */}
        <div className="flex items-center justify-center h-12 border-b border-white/10">
          <div className="group relative">
            <button
              onClick={toggleCollapsed}
              className="p-2 rounded-lg hover:bg-white/5 transition-all"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
                <path d="M2.5 16.88a1 1 0 0 1-.32-1.43l9-13.02a1 1 0 0 1 1.64 0l9 13.01a1 1 0 0 1-.32 1.44l-8.51 4.86a2 2 0 0 1-1.98 0Z"></path>
                <path d="M12 2v20"></path>
              </svg>
            </button>
            <div className="absolute left-full ml-2 top-1/2 -translate-y-1/2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity whitespace-nowrap z-50">
              escreve.ai
            </div>
          </div>
        </div>

        {/* Navigation Icons */}
        <div className="px-2 pt-2 space-y-1">
          {/* All Tasks */}
          <div className="group relative">
            <button
              onClick={() => { setActiveSection('tasks'); onViewChange('tasks'); }}
              className={`w-full flex items-center justify-center p-2.5 rounded-md transition-all duration-200 ${
                activeSection === 'tasks' ? 'bg-white/10 text-white' : 'text-gray-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="5" width="6" height="6" rx="1"></rect>
                <path d="m3 17 2 2 4-4"></path>
                <path d="M13 6h8"></path>
                <path d="M13 12h8"></path>
                <path d="M13 18h8"></path>
              </svg>
            </button>
            <div className="absolute left-full ml-2 top-1/2 -translate-y-1/2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity whitespace-nowrap z-50">
              Todas as Tarefas
            </div>
          </div>

          {/* Stats */}
          <div className="group relative">
            <button
              onClick={() => setShowStatsModal(true)}
              className={`w-full flex items-center justify-center p-2.5 rounded-md transition-all duration-200 ${
                showStatsModal ? 'bg-white/10 text-white' : 'text-gray-400 hover:bg-white/5 hover:text-white'
              }`}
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

          {/* Habits */}
          <div className="group relative">
            <button
              onClick={() => setActiveSection('habits')}
              className={`w-full flex items-center justify-center p-2.5 rounded-md transition-all duration-200 ${
                activeSection === 'habits' ? 'bg-white/10 text-white' : 'text-gray-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"></circle>
                <circle cx="12" cy="12" r="6"></circle>
                <circle cx="12" cy="12" r="2"></circle>
              </svg>
            </button>
            <div className="absolute left-full ml-2 top-1/2 -translate-y-1/2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity whitespace-nowrap z-50">
              Hábitos
            </div>
          </div>

          {/* Notes & Memories */}
          <div className="group relative">
            <button
              onClick={() => { setActiveSection('memories'); onViewChange('memories'); }}
              className={`w-full flex items-center justify-center p-2.5 rounded-md transition-all duration-200 ${
                activeSection === 'memories' ? 'bg-white/10 text-white' : 'text-gray-400 hover:bg-white/5 hover:text-white'
              }`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"></path>
              </svg>
            </button>
            <div className="absolute left-full ml-2 top-1/2 -translate-y-1/2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity whitespace-nowrap z-50">
              Notas e Memórias
            </div>
          </div>

          {/* Projects */}
          <div className="group relative">
            <button
              onClick={() => router.push('/projects')}
              className="w-full flex items-center justify-center p-2.5 rounded-md transition-all duration-200 text-gray-400 hover:bg-white/5 hover:text-white"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"></path>
                <path d="M2 10h20"></path>
              </svg>
            </button>
            <div className="absolute left-full ml-2 top-1/2 -translate-y-1/2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity whitespace-nowrap z-50">
              Projetos
            </div>
          </div>

          {/* Chats */}
          <div className="group relative">
            <button
              onClick={() => onViewChange('chat')}
              className="w-full flex items-center justify-center p-2.5 rounded-md transition-all duration-200 text-gray-400 hover:bg-white/5 hover:text-white"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M16 10a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 14.286V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
                <path d="M20 9a2 2 0 0 1 2 2v10.286a.71.71 0 0 1-1.212.502l-2.202-2.202A2 2 0 0 0 17.172 19H10a2 2 0 0 1-2-2v-1"></path>
              </svg>
            </button>
            <div className="absolute left-full ml-2 top-1/2 -translate-y-1/2 px-2 py-1 bg-gray-900 text-white text-xs rounded opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity whitespace-nowrap z-50">
              Conversas
            </div>
          </div>
        </div>

        {/* User Avatar at Bottom */}
        <div className="mt-auto border-t border-white/10 bg-[#09090B]">
          <div className="group relative">
            <button
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              className="flex items-center justify-center w-full p-3 hover:bg-white/5 transition-colors"
            >
              {userPhotoURL ? (
                <img
                  src={userPhotoURL}
                  alt={userName}
                  className="w-7 h-7 rounded-full object-cover"
                />
              ) : (
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center text-white text-xs font-medium">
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
    <div className="flex flex-col h-[100dvh] bg-[#09090B] border-r border-white/10 w-[260px] transition-all duration-200">
      {/* Header */}
      <div className="flex items-center h-12 px-2 border-b border-white/10 justify-between">
        <div className="flex items-center gap-2">
          <button
            onClick={toggleCollapsed}
            className="p-2 rounded-lg hover:bg-white/5 transition-all"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white rotate-180">
              <rect width="18" height="18" x="3" y="3" rx="2"></rect>
              <path d="M9 3v18"></path>
            </svg>
          </button>
          <div className="flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
              <path d="M2.5 16.88a1 1 0 0 1-.32-1.43l9-13.02a1 1 0 0 1 1.64 0l9 13.01a1 1 0 0 1-.32 1.44l-8.51 4.86a2 2 0 0 1-1.98 0Z"></path>
              <path d="M12 2v20"></path>
            </svg>
            <h1 className="text-white text-lg font-semibold">escreve.ai</h1>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <div className="px-2 pt-2 mb-1">
        <button
          onClick={() => { setActiveSection('tasks'); onViewChange('tasks'); }}
          className={`w-full flex items-center gap-1.5 text-[15px] px-2 py-1 rounded-md transition-all duration-200 ${
            activeSection === 'tasks' ? 'bg-white/10 text-white font-medium' : 'text-gray-400 hover:bg-white/5 hover:text-white'
          }`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="5" width="6" height="6" rx="1"></rect>
            <path d="m3 17 2 2 4-4"></path>
            <path d="M13 6h8"></path>
            <path d="M13 12h8"></path>
            <path d="M13 18h8"></path>
          </svg>
          <span>Todas as Tarefas</span>
        </button>
      </div>

      <div className="px-2 mb-1">
        <button
          onClick={() => setShowStatsModal(true)}
          className={`w-full flex items-center gap-1.5 text-[15px] px-2 py-1 rounded-md transition-all duration-200 ${
            showStatsModal ? 'bg-white/10 text-white font-medium' : 'text-gray-400 hover:bg-white/5 hover:text-white'
          }`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M13 17V9"></path>
            <path d="M18 17V5"></path>
            <path d="M3 3v16a2 2 0 0 0 2 2h16"></path>
            <path d="M8 17v-3"></path>
          </svg>
          <span>Estatísticas</span>
        </button>
      </div>

      <div className="px-2 mb-1">
        <button
          onClick={() => setActiveSection('habits')}
          className={`w-full flex items-center gap-1.5 text-[15px] px-2 py-1 rounded-md transition-all duration-200 ${
            activeSection === 'habits' ? 'bg-white/10 text-white font-medium' : 'text-gray-400 hover:bg-white/5 hover:text-white'
          }`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"></circle>
            <circle cx="12" cy="12" r="6"></circle>
            <circle cx="12" cy="12" r="2"></circle>
          </svg>
          <span>Hábitos</span>
        </button>
      </div>

      <div className="px-2 mb-1">
        <button
          onClick={() => { setActiveSection('memories'); onViewChange('memories'); }}
          className={`w-full flex items-center gap-1.5 text-[15px] px-2 py-1 rounded-md transition-all duration-200 ${
            activeSection === 'memories' ? 'bg-white/10 text-white font-medium' : 'text-gray-400 hover:bg-white/5 hover:text-white'
          }`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"></path>
          </svg>
          <span>Notas e Memórias</span>
        </button>
      </div>

      {/* Projects Section */}
      <div className="flex-1 min-h-0 flex flex-col px-2 pt-2">
        <div className="mb-1">
          <div className="w-full flex items-center justify-between gap-1.5 text-[15px] px-2 py-1 rounded bg-white/5 text-gray-400">
            <div className="flex items-center gap-1.5">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-500">
                <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"></path>
                <path d="M2 10h20"></path>
              </svg>
              <span>Projetos</span>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setShowNewProjectModal(true)}
                className="p-1 rounded transition-colors text-gray-400 hover:bg-white/10 hover:text-white"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12h14"></path>
                  <path d="M12 5v14"></path>
                </svg>
              </button>
            </div>
          </div>

          {/* Projects List */}
          <div className="mt-1 space-y-0.5 max-h-40 overflow-y-auto custom-scrollbar-thin">
            {/* Inbox always first */}
            <button className="w-full flex items-center gap-2 px-2 py-1 rounded-md text-[14px] text-left text-gray-400 hover:bg-white/5 hover:text-white transition-all">
              <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: 'rgb(255, 255, 255)' }}></div>
              <span className="truncate">Caixa de Entrada</span>
            </button>

            {projects.map((project, index) => (
              <button
                key={project.id}
                className="w-full flex items-center gap-2 px-2 py-1 rounded-md text-[14px] text-left text-gray-400 hover:bg-white/5 hover:text-white transition-all group"
              >
                <div
                  className="w-2 h-2 rounded-full flex-shrink-0"
                  style={{ backgroundColor: getProjectColor(index + 1) }}
                ></div>
                <span className="truncate">{project.name}</span>
              </button>
            ))}

            <button
              onClick={() => setShowNewProjectModal(true)}
              className="flex items-center gap-1.5 w-full px-2 py-1 text-xs text-gray-500 hover:text-white hover:bg-white/5 rounded transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14"></path>
                <path d="M12 5v14"></path>
              </svg>
              Novo projeto
            </button>
          </div>
        </div>

        {/* Chats Section */}
        <div className="flex-1 min-h-0 mt-4">
          <div className="flex items-center justify-between px-2 py-1.5 bg-white/5 rounded-sm mb-2">
            <h3 className="text-sm font-medium text-gray-400 flex items-center gap-1.5">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-500">
                <path d="M16 10a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 14.286V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
                <path d="M20 9a2 2 0 0 1 2 2v10.286a.71.71 0 0 1-1.212.502l-2.202-2.202A2 2 0 0 0 17.172 19H10a2 2 0 0 1-2-2v-1"></path>
              </svg>
              Conversas
            </h3>
          </div>

          <div className="overflow-y-auto max-h-[200px] custom-scrollbar-thin space-y-1">
            {groupedChats.last7Days.length > 0 && (
              <div>
                <div className="px-2 mb-1 text-xs text-gray-600 italic">Últimos 7 Dias</div>
                {groupedChats.last7Days.map(chat => (
                  <div key={chat.id} className="group rounded-md hover:bg-white/5 my-0.5">
                    <div className="w-full text-left px-2 py-1 cursor-pointer">
                      <h4 className="text-xs text-gray-400 truncate group-hover:text-white">{chat.title}</h4>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {groupedChats.last30Days.length > 0 && (
              <div>
                <div className="px-2 mt-2 mb-1 text-xs text-gray-600 italic">Últimos 30 Dias</div>
                {groupedChats.last30Days.map(chat => (
                  <div key={chat.id} className="group rounded-md hover:bg-white/5 my-0.5">
                    <div className="w-full text-left px-2 py-1 cursor-pointer">
                      <h4 className="text-xs text-gray-400 truncate group-hover:text-white">{chat.title}</h4>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {groupedChats.older.length > 0 && (
              <div>
                <div className="px-2 mt-2 mb-1 text-xs text-gray-600 italic">Mais de 30 Dias</div>
                {groupedChats.older.map(chat => (
                  <div key={chat.id} className="group rounded-md hover:bg-white/5 my-0.5">
                    <div className="w-full text-left px-2 py-1 cursor-pointer">
                      <h4 className="text-xs text-gray-400 truncate group-hover:text-white">{chat.title}</h4>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {chats.length === 0 && (
              <div className="px-2 py-4 text-center text-xs text-gray-600">
                Nenhuma conversa ainda
              </div>
            )}
          </div>
        </div>
      </div>

      {/* User Profile Footer */}
      <div className="border-t border-white/10 bg-[#09090B] relative profile-menu-container">
        <button
          onClick={() => setShowProfileMenu(!showProfileMenu)}
          className="flex items-center w-full px-3 py-3 hover:bg-white/5 transition-colors"
        >
          <div className="flex items-center gap-3 w-full">
            {userPhotoURL ? (
              <img
                src={userPhotoURL}
                alt={userName}
                className="w-7 h-7 rounded-full object-cover"
              />
            ) : (
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center text-white text-xs font-medium">
                {getInitials(userName)}
              </div>
            )}
            <div className="flex flex-col text-left min-w-0 flex-1">
              <span className="text-sm text-gray-300 truncate">{userName}</span>
              <span className="text-xs text-gray-500 truncate">Escreve.AI Free</span>
            </div>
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
              className={`text-gray-400 transition-transform ${showProfileMenu ? 'rotate-180' : ''}`}
            >
              <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
          </div>
        </button>

        {/* Profile Dropdown Menu */}
        {showProfileMenu && (
          <div className="absolute bottom-full left-2 right-2 mb-2 bg-[#1A1A1D] border border-white/10 rounded-lg shadow-lg overflow-hidden z-50">
            <button
              onClick={() => {
                setShowSettingsModal(true);
                setShowProfileMenu(false);
              }}
              className="w-full flex items-center gap-3 px-4 py-3 text-sm text-gray-300 hover:bg-white/5 transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"></path>
                <circle cx="12" cy="12" r="3"></circle>
              </svg>
              Configurações
            </button>

            <button className="w-full flex items-center gap-3 px-4 py-3 text-sm text-gray-300 hover:bg-white/5 transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"></path>
              </svg>
              Upgrade Plan
            </button>

            <button className="w-full flex items-center gap-3 px-4 py-3 text-sm text-gray-300 hover:bg-white/5 transition-colors relative">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path>
                <circle cx="9" cy="7" r="4"></circle>
                <path d="M22 21v-2a4 4 0 0 0-3-3.87"></path>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
              </svg>
              Programa de Indicação
              <span className="ml-auto px-2 py-0.5 text-xs bg-blue-500/20 text-blue-400 rounded-full">Novo</span>
            </button>

            <div className="border-t border-white/10 my-1"></div>

            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-3 text-sm text-red-400 hover:bg-red-500/10 transition-colors"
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
