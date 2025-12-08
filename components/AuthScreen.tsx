import React from 'react';
import { useSession } from '../contexts/SessionContext';
import Button from './UI/Button';
import { Github, Chrome, LogOut } from 'lucide-react';
import { signIn } from 'next-auth/react';
import { useState } from 'react';
import { auth } from '../utils/firebase';
import { GoogleAuthProvider, signInWithPopup, signOut, signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';

interface AuthScreenProps {}

const AuthScreen: React.FC<AuthScreenProps> = () => {
  const { startNewSession } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [user, setUser] = useState<any>(null);
  const [error, setError] = useState('');
  const [isLogin, setIsLogin] = useState(true);

  React.useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(u => setUser(u));
    return () => unsubscribe();
  }, []);

  const handleGitHubLogin = () => {
    signIn('github', { callbackUrl: '/tasks' });
  };

  const handleGoogleLogin = async () => {
    setError('');
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      setUser(result.user);
    } catch (e: any) {
      setError(e.message);
    }
  };

  const handleEmailLogin = async () => {
    setError('');
    try {
      const result = await signInWithEmailAndPassword(auth, email, password);
      setUser(result.user);
    } catch (e: any) {
      setError(e.message);
    }
  };

  const handleEmailSignup = async () => {
    setError('');
    try {
      const result = await createUserWithEmailAndPassword(auth, email, password);
      setUser(result.user);
      sessionStorage.clear();
      localStorage.removeItem('lastSessionId');
      localStorage.removeItem('sessions');
      startNewSession();
    } catch (e: any) {
      setError(e.message);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setUser(null);
    setIsLogin(true);
    setEmail('');
    setPassword('');
  };

  return (
    <div className="flex items-center justify-center min-h-screen w-screen bg-[#09090B] text-white overflow-hidden">
      {/* Background gradient effects */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 -left-1/4 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-1/4 -right-1/4 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-cyan-500/10 rounded-full blur-3xl"></div>
      </div>

      <div className="relative z-10 w-full max-w-md p-8 glass rounded-3xl border border-white/10 shadow-2xl animate-scale-in">
        {/* Logo */}
        <div className="flex justify-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center shadow-xl shadow-purple-500/30 animate-float">
            <svg width="32" height="32" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M50 0L100 25L50 50L0 25L50 0Z" fill="white"/>
              <path d="M50 50L100 25L100 75L50 100L0 75L0 25L50 50Z" fill="rgba(255,255,255,0.6)"/>
            </svg>
          </div>
        </div>

        <h1 className="text-3xl font-bold text-center mb-2 gradient-text">
          {isLogin ? 'Bem-vindo de volta' : 'Criar conta'}
        </h1>
        <p className="text-gray-400 text-center mb-8">
          {isLogin ? 'Entre na sua conta escreve.ai' : 'Comece sua jornada com escreve.ai'}
        </p>

        {!user ? (
          <div className="space-y-4 animate-fade-in">
            {/* Social Login Buttons */}
            <button
              onClick={handleGitHubLogin}
              className="w-full flex items-center justify-center gap-3 p-4 rounded-xl bg-white text-black font-semibold transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg"
            >
              <Github size={20} />
              <span>Continuar com GitHub</span>
            </button>

            <button
              onClick={handleGoogleLogin}
              className="w-full flex items-center justify-center gap-3 p-4 rounded-xl bg-white/5 border border-white/10 text-white font-semibold transition-all duration-300 hover:bg-white/10 hover:-translate-y-0.5"
            >
              <Chrome size={20} />
              <span>Continuar com Google</span>
            </button>

            <div className="flex items-center gap-4 my-6">
              <div className="flex-1 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent"></div>
              <span className="text-gray-500 text-sm">ou</span>
              <div className="flex-1 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent"></div>
            </div>

            {/* Email/Password Form */}
            <div className="space-y-4">
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="E-mail"
                className="w-full px-4 py-4 rounded-xl bg-[#1F1F23] border border-white/10 text-white placeholder-gray-500 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all"
              />
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Senha"
                className="w-full px-4 py-4 rounded-xl bg-[#1F1F23] border border-white/10 text-white placeholder-gray-500 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all"
              />

              <Button
                onClick={isLogin ? handleEmailLogin : handleEmailSignup}
                variant="primary"
                className="w-full py-4"
                glow
              >
                {isLogin ? 'Entrar' : 'Criar conta'}
              </Button>
            </div>

            {error && (
              <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm animate-fade-in">
                {error}
              </div>
            )}

            <button
              className="w-full text-center text-gray-400 hover:text-white transition-colors py-2"
              onClick={() => { setIsLogin(!isLogin); setError(''); }}
            >
              {isLogin ? 'Criar uma conta' : 'Já tem uma conta? Entrar'}
            </button>
          </div>
        ) : (
          <div className="space-y-6 animate-fade-in">
            <div className="text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-br from-purple-500/20 to-blue-500/20 border border-white/10 flex items-center justify-center">
                <span className="text-2xl">{user.email?.[0]?.toUpperCase() || user.displayName?.[0]?.toUpperCase() || '?'}</span>
              </div>
              <p className="text-gray-400">Conectado como</p>
              <p className="text-white font-semibold">{user.email || user.displayName}</p>
            </div>

            <Button
              onClick={handleLogout}
              variant="secondary"
              className="w-full py-4 flex items-center justify-center gap-2"
            >
              <LogOut size={18} />
              <span>Sair</span>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default AuthScreen;
