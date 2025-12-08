import React from 'react';
import type { AppProps } from 'next/app';
import '../styles/globals.css';
import '../styles/components.css';
import Sidebar from '../components/Sidebar';
import RightSidebar from '../components/RightSidebar';
import ChatScreen from '../components/ChatScreen';
import UserContext from '../components/UserContext';
import StreakBadge from '../components/StreakBadge';
import { RefreshProvider } from '../contexts/RefreshContext';
import { SessionProvider } from '../contexts/SessionContext';
import { updateStreak, getStreak } from '../utils/storage';
// import AuthScreen from '../components/AuthScreen'; // Disabled auth
// import { SessionProvider, useSession } from 'next-auth/react'; // Disabled auth

export default function App(props: AppProps) {
  return (
    // <SessionProvider session={props.pageProps.session}> // Disabled auth
      <AppContent {...props} />
    // </SessionProvider> // Disabled auth
  );
}

function AppContent({ Component, pageProps, router }: AppProps) {
  const [loading, setLoading] = React.useState(true);
  const [isAuthenticated, setIsAuthenticated] = React.useState(false);
  const [currentView, setCurrentView] = React.useState<'chat' | 'tasks' | 'notes' | 'memories'>('chat');
  const [streak, setStreak] = React.useState(0);

  React.useEffect(() => {
    import('../utils/firebase').then(({ auth }) => {
      const unsubscribe = auth.onAuthStateChanged(async (user) => {
        setIsAuthenticated(!!user);
        setLoading(false);

        // Update and get streak when user is authenticated
        if (user) {
          const currentStreak = await updateStreak(user.uid);
          setStreak(currentStreak);
        }

        // Only redirect to /auth if not authenticated and not already on /auth
        if (!user && typeof window !== 'undefined' && window.location.pathname !== '/auth') {
          window.location.href = '/auth';
        }
        // If authenticated and on /auth, redirect to home
        if (user && typeof window !== 'undefined' && window.location.pathname === '/auth') {
          window.location.href = '/';
        }
      });
      return () => unsubscribe();
    });
  }, []);

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen text-white text-xl">Carregando...</div>;
  }


  if (!isAuthenticated) {
    // Show AuthScreen as a full overlay, hiding all app content
    const AuthScreen = require('../components/AuthScreen').default;
    return (
      <SessionProvider>
        <AuthScreen />
      </SessionProvider>
    );
  }

  const TasksList = require('../components/TasksList').default;
  const NotesTimeline = require('../components/NotesTimeline').default;

  return (
    <SessionProvider>
      <RefreshProvider>
        <div className="flex h-[100dvh] overflow-hidden">
          {/* Left Sidebar */}
          <div className="flex-shrink-0 w-[260px]">
            <Sidebar currentView={currentView} onViewChange={setCurrentView} />
          </div>

          {/* Main Content Area */}
          <div className="flex-1 flex flex-col bg-[#09090B]">
            {/* User Context Dropdown */}
            <UserContext />

            {/* Header with Toggle and Streak */}
            <div className="flex items-center justify-between px-4 h-16 border-b border-white/10">
              <div className="flex-1"></div>
              <div className="flex items-center gap-1 p-1 rounded-xl bg-white/5 border border-white/10">
                <button
                  onClick={() => setCurrentView('chat')}
                  className={`px-6 py-2 rounded-lg text-sm font-medium transition-all ${
                    currentView === 'chat'
                      ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white shadow-lg'
                      : 'text-gray-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  conversa
                </button>
                <button
                  onClick={() => setCurrentView('tasks')}
                  className={`px-6 py-2 rounded-lg text-sm font-medium transition-all ${
                    currentView === 'tasks'
                      ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white shadow-lg'
                      : 'text-gray-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  tarefas
                </button>
                <button
                  onClick={() => setCurrentView('notes')}
                  className={`px-6 py-2 rounded-lg text-sm font-medium transition-all ${
                    currentView === 'notes'
                      ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white shadow-lg'
                      : 'text-gray-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  notas
                </button>
              </div>
              <div className="flex-1 flex justify-end">
                <StreakBadge streak={streak} showLabel={true} />
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-auto">
              {currentView === 'chat' && <ChatScreen />}
              {currentView === 'tasks' && <TasksList />}
              {currentView === 'notes' && <NotesTimeline />}
            </div>
          </div>

          {/* Right Sidebar */}
          <div className="flex-shrink-0 w-[50px]">
            <RightSidebar />
          </div>
        </div>
      </RefreshProvider>
    </SessionProvider>
  );
}