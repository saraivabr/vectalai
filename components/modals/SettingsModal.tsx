import React, { useState, useEffect } from 'react';
import { X, Settings, User, Bell, Palette, Key, Globe, Brain, Zap } from 'lucide-react';
import { auth } from '../../utils/firebase';
import { updateProfile, updatePassword, EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface UserSettings {
  notifications: {
    tasks: boolean;
    ideas: boolean;
    reminders: boolean;
    sounds: boolean;
  };
  appearance: {
    theme: 'dark' | 'light' | 'system';
    language: 'pt-BR' | 'en-US' | 'es';
    compactMode: boolean;
  };
  ai: {
    defaultModel: string;
    autoSuggestions: boolean;
    proactiveMode: boolean;
  };
}

const defaultSettings: UserSettings = {
  notifications: {
    tasks: true,
    ideas: false,
    reminders: true,
    sounds: true,
  },
  appearance: {
    theme: 'dark',
    language: 'pt-BR',
    compactMode: false,
  },
  ai: {
    defaultModel: 'deepseek/deepseek-r1-0528',
    autoSuggestions: true,
    proactiveMode: true,
  },
};

const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'profile' | 'notifications' | 'appearance' | 'ai' | 'security'>('profile');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [settings, setSettings] = useState<UserSettings>(defaultSettings);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  // Password change state
  const [showPasswordChange, setShowPasswordChange] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');

  useEffect(() => {
    if (isOpen) {
      // Load user data
      const user = auth.currentUser;
      if (user) {
        setDisplayName(user.displayName || '');
        setEmail(user.email || '');
      }

      // Load settings from localStorage
      const savedSettings = localStorage.getItem('vectal-user-settings');
      if (savedSettings) {
        setSettings({ ...defaultSettings, ...JSON.parse(savedSettings) });
      }
    }
  }, [isOpen]);

  const handleSave = async () => {
    setIsSaving(true);
    setSaveMessage('');

    try {
      const user = auth.currentUser;

      // Update Firebase profile
      if (user && displayName !== user.displayName) {
        await updateProfile(user, { displayName });
      }

      // Save settings to localStorage
      localStorage.setItem('vectal-user-settings', JSON.stringify(settings));

      setSaveMessage('Configurações salvas com sucesso!');
      setTimeout(() => {
        setSaveMessage('');
        onClose();
      }, 1500);
    } catch (error) {
      console.error('Error saving settings:', error);
      setSaveMessage('Erro ao salvar configurações');
    } finally {
      setIsSaving(false);
    }
  };

  const handlePasswordChange = async () => {
    setPasswordError('');

    if (newPassword !== confirmPassword) {
      setPasswordError('As senhas não coincidem');
      return;
    }

    if (newPassword.length < 6) {
      setPasswordError('A senha deve ter pelo menos 6 caracteres');
      return;
    }

    try {
      const user = auth.currentUser;
      if (user && user.email) {
        // Re-authenticate user
        const credential = EmailAuthProvider.credential(user.email, currentPassword);
        await reauthenticateWithCredential(user, credential);

        // Update password
        await updatePassword(user, newPassword);

        setShowPasswordChange(false);
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setSaveMessage('Senha alterada com sucesso!');
        setTimeout(() => setSaveMessage(''), 3000);
      }
    } catch (error: any) {
      if (error.code === 'auth/wrong-password') {
        setPasswordError('Senha atual incorreta');
      } else {
        setPasswordError('Erro ao alterar senha');
      }
    }
  };

  const updateNotification = (key: keyof UserSettings['notifications'], value: boolean) => {
    setSettings(prev => ({
      ...prev,
      notifications: { ...prev.notifications, [key]: value }
    }));
  };

  const updateAppearance = (key: keyof UserSettings['appearance'], value: any) => {
    setSettings(prev => ({
      ...prev,
      appearance: { ...prev.appearance, [key]: value }
    }));
  };

  const updateAI = (key: keyof UserSettings['ai'], value: any) => {
    setSettings(prev => ({
      ...prev,
      ai: { ...prev.ai, [key]: value }
    }));
  };

  if (!isOpen) return null;

  const tabs = [
    { id: 'profile', label: 'Perfil', icon: User },
    { id: 'notifications', label: 'Notificações', icon: Bell },
    { id: 'appearance', label: 'Aparência', icon: Palette },
    { id: 'ai', label: 'IA', icon: Brain },
    { id: 'security', label: 'Segurança', icon: Key },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
      <div className="w-full max-w-4xl mx-4 rounded-2xl bg-neutral-900 border border-neutral-800 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-neutral-800">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-purple-500/20">
              <Settings className="text-purple-400" size={20} />
            </div>
            <h2 className="text-xl font-semibold text-white">Configurações</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-white transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex">
          {/* Sidebar tabs */}
          <div className="w-48 border-r border-neutral-800 p-4">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors mb-1 ${
                  activeTab === tab.id
                    ? 'bg-purple-600/20 text-purple-400'
                    : 'text-gray-400 hover:bg-neutral-800 hover:text-white'
                }`}
              >
                <tab.icon size={18} />
                {tab.label}
              </button>
            ))}
          </div>

          {/* Content */}
          <div className="flex-1 p-6 max-h-[500px] overflow-y-auto">
            {/* Profile Tab */}
            {activeTab === 'profile' && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-white mb-4">Informações do Perfil</h3>

                <div className="space-y-4">
                  <div>
                    <label className="text-white text-sm font-medium block mb-2">Nome de exibição</label>
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Seu nome"
                      className="w-full px-4 py-3 bg-neutral-800 text-white rounded-lg border border-neutral-700 focus:border-purple-500 focus:outline-none transition-colors"
                    />
                  </div>

                  <div>
                    <label className="text-white text-sm font-medium block mb-2">Email</label>
                    <input
                      type="email"
                      value={email}
                      disabled
                      className="w-full px-4 py-3 bg-neutral-800/50 text-gray-400 rounded-lg border border-neutral-700 cursor-not-allowed"
                    />
                    <p className="text-xs text-gray-500 mt-1">O email não pode ser alterado</p>
                  </div>
                </div>
              </div>
            )}

            {/* Notifications Tab */}
            {activeTab === 'notifications' && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-white mb-4">Preferências de Notificação</h3>

                {[
                  { key: 'tasks', label: 'Notificações de tarefas', desc: 'Receba alertas quando tarefas estiverem próximas do prazo' },
                  { key: 'reminders', label: 'Notificações de lembretes', desc: 'Receba alertas de lembretes configurados' },
                  { key: 'ideas', label: 'Sugestões de ideias', desc: 'Receba sugestões baseadas em suas atividades' },
                  { key: 'sounds', label: 'Sons de notificação', desc: 'Reproduzir sons ao receber notificações' },
                ].map((item) => (
                  <div key={item.key} className="flex items-center justify-between p-4 rounded-lg bg-neutral-800/50 hover:bg-neutral-800 transition-colors">
                    <div>
                      <span className="text-white text-sm font-medium">{item.label}</span>
                      <p className="text-xs text-gray-500 mt-0.5">{item.desc}</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        className="sr-only peer"
                        checked={settings.notifications[item.key as keyof UserSettings['notifications']]}
                        onChange={(e) => updateNotification(item.key as keyof UserSettings['notifications'], e.target.checked)}
                      />
                      <div className="w-11 h-6 bg-neutral-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                    </label>
                  </div>
                ))}
              </div>
            )}

            {/* Appearance Tab */}
            {activeTab === 'appearance' && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-white mb-4">Aparência</h3>

                <div className="p-4 rounded-lg bg-neutral-800/50">
                  <label className="text-white text-sm font-medium block mb-3">Tema</label>
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { value: 'dark', label: 'Escuro' },
                      { value: 'light', label: 'Claro' },
                      { value: 'system', label: 'Sistema' },
                    ].map((theme) => (
                      <button
                        key={theme.value}
                        onClick={() => updateAppearance('theme', theme.value)}
                        className={`p-3 rounded-lg border text-sm transition-colors ${
                          settings.appearance.theme === theme.value
                            ? 'border-purple-500 bg-purple-500/20 text-purple-400'
                            : 'border-neutral-700 text-gray-400 hover:border-neutral-600'
                        }`}
                      >
                        {theme.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-4 rounded-lg bg-neutral-800/50">
                  <label className="text-white text-sm font-medium block mb-3 flex items-center gap-2">
                    <Globe size={16} />
                    Idioma
                  </label>
                  <select
                    value={settings.appearance.language}
                    onChange={(e) => updateAppearance('language', e.target.value)}
                    className="w-full px-4 py-3 bg-neutral-700 text-white rounded-lg border border-neutral-600 focus:border-purple-500 focus:outline-none transition-colors"
                  >
                    <option value="pt-BR">Português (Brasil)</option>
                    <option value="en-US">English (US)</option>
                    <option value="es">Español</option>
                  </select>
                </div>

                <div className="flex items-center justify-between p-4 rounded-lg bg-neutral-800/50">
                  <div>
                    <span className="text-white text-sm font-medium">Modo compacto</span>
                    <p className="text-xs text-gray-500 mt-0.5">Reduz o espaçamento entre elementos</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      className="sr-only peer"
                      checked={settings.appearance.compactMode}
                      onChange={(e) => updateAppearance('compactMode', e.target.checked)}
                    />
                    <div className="w-11 h-6 bg-neutral-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                  </label>
                </div>
              </div>
            )}

            {/* AI Tab */}
            {activeTab === 'ai' && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                  <Zap className="text-yellow-400" size={20} />
                  Configurações de IA
                </h3>

                <div className="p-4 rounded-lg bg-neutral-800/50">
                  <label className="text-white text-sm font-medium block mb-3">Modelo padrão</label>
                  <select
                    value={settings.ai.defaultModel}
                    onChange={(e) => updateAI('defaultModel', e.target.value)}
                    className="w-full px-4 py-3 bg-neutral-700 text-white rounded-lg border border-neutral-600 focus:border-purple-500 focus:outline-none transition-colors"
                  >
                    <option value="deepseek/deepseek-r1-0528">DeepSeek R1</option>
                    <option value="haiku">Claude Haiku (Rápido)</option>
                    <option value="sonnet">Claude Sonnet (Balanceado)</option>
                    <option value="opus">Claude Opus (Avançado)</option>
                  </select>
                </div>

                <div className="flex items-center justify-between p-4 rounded-lg bg-neutral-800/50">
                  <div>
                    <span className="text-white text-sm font-medium">Sugestões automáticas</span>
                    <p className="text-xs text-gray-500 mt-0.5">A IA sugere ações baseadas no contexto</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      className="sr-only peer"
                      checked={settings.ai.autoSuggestions}
                      onChange={(e) => updateAI('autoSuggestions', e.target.checked)}
                    />
                    <div className="w-11 h-6 bg-neutral-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                  </label>
                </div>

                <div className="flex items-center justify-between p-4 rounded-lg bg-neutral-800/50">
                  <div>
                    <span className="text-white text-sm font-medium">Modo proativo</span>
                    <p className="text-xs text-gray-500 mt-0.5">A IA inicia conversas com sugestões úteis</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      className="sr-only peer"
                      checked={settings.ai.proactiveMode}
                      onChange={(e) => updateAI('proactiveMode', e.target.checked)}
                    />
                    <div className="w-11 h-6 bg-neutral-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                  </label>
                </div>
              </div>
            )}

            {/* Security Tab */}
            {activeTab === 'security' && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-white mb-4">Segurança</h3>

                {!showPasswordChange ? (
                  <div className="space-y-3">
                    <button
                      onClick={() => setShowPasswordChange(true)}
                      className="w-full p-4 rounded-lg bg-neutral-800/50 hover:bg-neutral-800 transition-colors text-left flex items-center justify-between"
                    >
                      <div>
                        <span className="text-white text-sm font-medium">Alterar senha</span>
                        <p className="text-xs text-gray-500 mt-0.5">Atualize sua senha de acesso</p>
                      </div>
                      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-400">
                        <path d="m9 18 6-6-6-6"/>
                      </svg>
                    </button>

                    <div className="p-4 rounded-lg bg-neutral-800/50">
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="text-white text-sm font-medium">Autenticação de dois fatores</span>
                          <p className="text-xs text-gray-500 mt-0.5">Adicione uma camada extra de segurança</p>
                        </div>
                        <span className="px-2 py-1 text-xs bg-yellow-500/20 text-yellow-400 rounded">Em breve</span>
                      </div>
                    </div>

                    <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20">
                      <span className="text-red-400 text-sm font-medium">Zona de perigo</span>
                      <p className="text-xs text-gray-500 mt-1 mb-3">Ações irreversíveis</p>
                      <button className="px-4 py-2 text-sm bg-red-600/20 hover:bg-red-600/30 text-red-400 rounded-lg transition-colors">
                        Excluir minha conta
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <button
                      onClick={() => {
                        setShowPasswordChange(false);
                        setPasswordError('');
                      }}
                      className="text-sm text-gray-400 hover:text-white flex items-center gap-2"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="m15 18-6-6 6-6"/>
                      </svg>
                      Voltar
                    </button>

                    <div>
                      <label className="text-white text-sm font-medium block mb-2">Senha atual</label>
                      <input
                        type="password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        className="w-full px-4 py-3 bg-neutral-800 text-white rounded-lg border border-neutral-700 focus:border-purple-500 focus:outline-none transition-colors"
                      />
                    </div>

                    <div>
                      <label className="text-white text-sm font-medium block mb-2">Nova senha</label>
                      <input
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="w-full px-4 py-3 bg-neutral-800 text-white rounded-lg border border-neutral-700 focus:border-purple-500 focus:outline-none transition-colors"
                      />
                    </div>

                    <div>
                      <label className="text-white text-sm font-medium block mb-2">Confirmar nova senha</label>
                      <input
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full px-4 py-3 bg-neutral-800 text-white rounded-lg border border-neutral-700 focus:border-purple-500 focus:outline-none transition-colors"
                      />
                    </div>

                    {passwordError && (
                      <p className="text-sm text-red-400">{passwordError}</p>
                    )}

                    <button
                      onClick={handlePasswordChange}
                      className="w-full px-4 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
                    >
                      Alterar senha
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-neutral-800/50 border-t border-neutral-800 flex items-center justify-between">
          {saveMessage && (
            <span className={`text-sm ${saveMessage.includes('Erro') ? 'text-red-400' : 'text-green-400'}`}>
              {saveMessage}
            </span>
          )}
          <div className="flex gap-3 ml-auto">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm text-gray-400 hover:text-white transition-colors"
            >
              Cancelar
            </button>
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="px-6 py-2 text-sm bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors disabled:opacity-50"
            >
              {isSaving ? 'Salvando...' : 'Salvar alterações'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;
