import React from 'react';
import type { AppProps } from 'next/app';
import '../styles/globals.css';
import Sidebar from '../components/Sidebar';
import RightSidebar from '../components/RightSidebar';
import ChatScreen from '../components/ChatScreen';
import UserContext from '../components/UserContext';
import StreakBadge from '../components/StreakBadge';
import DailyTaskPopup from '../components/modals/DailyTaskPopup';
import { RefreshProvider } from '../contexts/RefreshContext';
import { SessionProvider } from '../contexts/SessionContext';
import { ToastProvider } from '../components/UI/Toast';
import ErrorBoundary from '../components/ErrorBoundary';
import { updateStreak, getStreak, getFocusOfDayTask, updateTask, Task } from '../utils/storage';
import { getReminderChecker } from '../utils/reminderChecker';
// import AuthScreen from '../components/AuthScreen'; // Disabled auth
// import { SessionProvider, useSession } from 'next-auth/react'; // Disabled auth

// App component with ErrorBoundary and ToastProvider for error handling and notifications
export default function App(props: AppProps) {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AppContent {...props} />
      </ToastProvider>
    </ErrorBoundary>
  );
}

function AppContent({ Component, pageProps, router }: AppProps) {
  const [loading, setLoading] = React.useState(true);
  const [isAuthenticated, setIsAuthenticated] = React.useState(false);
  const [streak, setStreak] = React.useState(0);
  const [focusTask, setFocusTask] = React.useState<Task | null>(null);
  const [showFocusPopup, setShowFocusPopup] = React.useState(false);
  const [reminderCheckerInitialized, setReminderCheckerInitialized] = React.useState(false);

  React.useEffect(() => {
    import('../utils/firebase').then(({ auth }) => {
      const unsubscribe = auth.onAuthStateChanged(async (user) => {
        setIsAuthenticated(!!user);
        setLoading(false);

        // Update and get streak when user is authenticated
        if (user) {
          const currentStreak = await updateStreak(user.uid);
          setStreak(currentStreak);

          // Fetch and show focus of day task
          const focusOfDay = await getFocusOfDayTask();
          if (focusOfDay) {
            setFocusTask(focusOfDay);
            setShowFocusPopup(true);
          }
        }

        // Only redirect to /auth if not authenticated and not already on /auth
        if (!user && typeof window !== 'undefined' && window.location.pathname !== '/auth') {
          window.location.href = '/auth';
        }
        // If authenticated and on /auth, redirect to home
        if (user && typeof window !== 'undefined' && window.location.pathname === '/auth') {
          window.location.href = '/agent'; // Redirect to agent/chat by default
        }
      });
      return () => unsubscribe();
    });
  }, []);

  // Initialize Reminder Checker when user is authenticated
  React.useEffect(() => {
    if (isAuthenticated && !loading && !reminderCheckerInitialized) {
      const initializeReminderChecker = async () => {
        try {
          const checker = getReminderChecker();

          // Solicitar permissão de notificação na primeira vez
          const permissionGranted = await checker.requestNotificationPermission();

          if (permissionGranted) {
            // Iniciar verificação periódica
            checker.start();
            console.log('Sistema de lembretes inicializado com sucesso');
          } else {
            console.warn('Permissão de notificação negada. Lembretes não funcionarão.');
          }

          setReminderCheckerInitialized(true);
        } catch (error) {
          console.error('Erro ao inicializar sistema de lembretes:', error);
        }
      };

      initializeReminderChecker();

      // Cleanup: parar o checker quando o componente for desmontado
      return () => {
        const checker = getReminderChecker();
        checker.stop();
      };
    }
  }, [isAuthenticated, loading, reminderCheckerInitialized]);

  const handleCompleteTask = async () => {
    if (focusTask) {
      await updateTask(focusTask.id, { completed: true });
      setShowFocusPopup(false);
      setFocusTask(null);
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen text-white text-xl">Carregando...</div>;
  }

  // If on public page (like auth), render without layout 
  if (router.pathname === '/auth' || !isAuthenticated) {
    if (!isAuthenticated && router.pathname !== '/auth') {
      // Should have been redirected by useEffect, but render nothing or loader to be safe
      return null;
    }

    const AuthScreen = require('../components/AuthScreen').default;
    return (
      <SessionProvider>
        <AuthScreen />
      </SessionProvider>
    );
  }

  return (
    <SessionProvider>
      <RefreshProvider>
        <div className="flex h-[100dvh] overflow-hidden">
          {/* Left Sidebar */}
          <div className="flex-shrink-0 w-[260px]">
            <Sidebar />
          </div>

          {/* Main Content Area */}
          <div className="flex-1 flex flex-col bg-[#09090B]">
            {/* User Context Dropdown */}
            <UserContext />

            {/* Header with Toggle and Streak */}
            <div className="flex items-center justify-between px-4 h-16 border-b border-white/10">
              <div className="flex-1"></div>
              {/* Central Navigation Buttons - Optional: could be removed if Sidebar handles all nav */}
              {/* For now, keeping them but making them use router.push if we want to keep this top bar nav */}

              <div className="flex-1 flex justify-end">
                <StreakBadge streak={streak} showLabel={true} />
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-auto">
              <ErrorBoundary>
                <Component {...pageProps} />
              </ErrorBoundary>
            </div>
          </div>

          {/* Right Sidebar */}
          <div className="flex-shrink-0 w-[50px]">
            <RightSidebar />
          </div>
        </div>

        {/* Daily Task Popup */}
        {showFocusPopup && focusTask && (
          <DailyTaskPopup
            task={focusTask}
            onClose={() => setShowFocusPopup(false)}
            onComplete={handleCompleteTask}
          />
        )}
      </RefreshProvider>
    </SessionProvider>
  );
}