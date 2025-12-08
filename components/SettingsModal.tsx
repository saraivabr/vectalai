import React, { useState } from 'react';
import Button from './UI/Button';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type SettingsSection = 'general' | 'mcp' | 'subscription' | 'calendar' | 'todoist' | 'microphone' | 'data';

const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const [activeSection, setActiveSection] = useState<SettingsSection>('general');
  const [matrixAnimation, setMatrixAnimation] = useState(true);
  const [smartSuggestions, setSmartSuggestions] = useState(true);
  const [habitReminders, setHabitReminders] = useState(false);
  const [pushNotifications, setPushNotifications] = useState(false);

  if (!isOpen) return null;

  const handleTestNotification = () => {
    if ('Notification' in window) {
      Notification.requestPermission().then((permission) => {
        if (permission === 'granted') {
          new Notification('Escreve.AI', {
            body: 'As notificações estão funcionando!',
            icon: '/icon.png',
          });
        }
      });
    }
  };

  const handleExportData = () => {
    const data = {
      tasks: localStorage.getItem('escreve-tasks'),
      projects: localStorage.getItem('escreve-projects'),
      chats: localStorage.getItem('escreve-chats'),
      notes: localStorage.getItem('escreve-notes'),
      exportedAt: new Date().toISOString(),
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `escreve-ai-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportData = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
          try {
            const data = JSON.parse(event.target?.result as string);
            if (data.tasks) localStorage.setItem('escreve-tasks', data.tasks);
            if (data.projects) localStorage.setItem('escreve-projects', data.projects);
            if (data.chats) localStorage.setItem('escreve-chats', data.chats);
            if (data.notes) localStorage.setItem('escreve-notes', data.notes);
            alert('Dados importados com sucesso!');
            window.location.reload();
          } catch (error) {
            alert('Erro ao importar dados. Verifique se o arquivo está correto.');
          }
        };
        reader.readAsText(file);
      }
    };
    input.click();
  };

  const renderSectionContent = () => {
    switch (activeSection) {
      case 'general':
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-white mb-6">Configurações Gerais</h2>
            </div>

            <div className="space-y-4">
              {/* Matrix Animation Toggle */}
              <div className="flex items-center justify-between p-4 rounded-xl bg-white/5 border border-white/10 hover:bg-white/8 transition-all">
                <div className="flex-1">
                  <h3 className="text-white font-medium mb-1">Animação Matrix</h3>
                  <p className="text-gray-400 text-sm">Mostrar animação de caracteres azuis no chat</p>
                </div>
                <button
                  onClick={() => setMatrixAnimation(!matrixAnimation)}
                  className={`relative w-12 h-6 rounded-full transition-all duration-300 ${
                    matrixAnimation ? 'bg-gradient-to-r from-purple-500 to-blue-500' : 'bg-gray-700'
                  }`}
                >
                  <div
                    className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform duration-300 ${
                      matrixAnimation ? 'transform translate-x-6' : ''
                    }`}
                  />
                </button>
              </div>

              {/* Smart Project Suggestions Toggle */}
              <div className="flex items-center justify-between p-4 rounded-xl bg-white/5 border border-white/10 hover:bg-white/8 transition-all">
                <div className="flex-1">
                  <h3 className="text-white font-medium mb-1">Sugestões Inteligentes de Projetos</h3>
                  <p className="text-gray-400 text-sm">Mover tarefas do Inbox para projetos automaticamente</p>
                </div>
                <button
                  onClick={() => setSmartSuggestions(!smartSuggestions)}
                  className={`relative w-12 h-6 rounded-full transition-all duration-300 ${
                    smartSuggestions ? 'bg-gradient-to-r from-purple-500 to-blue-500' : 'bg-gray-700'
                  }`}
                >
                  <div
                    className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform duration-300 ${
                      smartSuggestions ? 'transform translate-x-6' : ''
                    }`}
                  />
                </button>
              </div>

              {/* Habit Reminders Toggle */}
              <div className="flex items-center justify-between p-4 rounded-xl bg-white/5 border border-white/10 hover:bg-white/8 transition-all">
                <div className="flex-1">
                  <h3 className="text-white font-medium mb-1">Lembretes de Hábitos</h3>
                  <p className="text-gray-400 text-sm">Receber lembretes de hábitos por email</p>
                </div>
                <button
                  onClick={() => setHabitReminders(!habitReminders)}
                  className={`relative w-12 h-6 rounded-full transition-all duration-300 ${
                    habitReminders ? 'bg-gradient-to-r from-purple-500 to-blue-500' : 'bg-gray-700'
                  }`}
                >
                  <div
                    className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform duration-300 ${
                      habitReminders ? 'transform translate-x-6' : ''
                    }`}
                  />
                </button>
              </div>

              {/* Push Notifications Toggle */}
              <div className="flex items-center justify-between p-4 rounded-xl bg-white/5 border border-white/10 hover:bg-white/8 transition-all">
                <div className="flex-1">
                  <h3 className="text-white font-medium mb-1">Notificações Push</h3>
                  <p className="text-gray-400 text-sm">Receber notificações no navegador</p>
                </div>
                <button
                  onClick={() => setPushNotifications(!pushNotifications)}
                  className={`relative w-12 h-6 rounded-full transition-all duration-300 ${
                    pushNotifications ? 'bg-gradient-to-r from-purple-500 to-blue-500' : 'bg-gray-700'
                  }`}
                >
                  <div
                    className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform duration-300 ${
                      pushNotifications ? 'transform translate-x-6' : ''
                    }`}
                  />
                </button>
              </div>

              {pushNotifications && (
                <div className="pl-4">
                  <Button variant="secondary" size="sm" onClick={handleTestNotification}>
                    Enviar Notificação de Teste
                  </Button>
                </div>
              )}
            </div>
          </div>
        );

      case 'mcp':
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-white mb-6">MCP Setup</h2>
            </div>

            <div className="space-y-4">
              <Button variant="primary" size="md">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12h14"></path>
                  <path d="M12 5v14"></path>
                </svg>
                Create Key
              </Button>

              <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                <p className="text-gray-400 text-sm mb-4">Loading API keys...</p>
              </div>

              <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                <h3 className="text-white font-medium mb-3">Instruções de Configuração</h3>
                <ol className="space-y-2 text-sm text-gray-400">
                  <li className="flex items-start gap-2">
                    <span className="text-purple-400 font-semibold">1.</span>
                    <span>Run this in your terminal:</span>
                  </li>
                  <div className="ml-4 p-3 rounded-lg bg-black/50 border border-white/10 font-mono text-xs text-cyan-400 overflow-x-auto">
                    npm install -g mcp-remote
                  </div>
                  <li className="flex items-start gap-2 mt-4">
                    <span className="text-purple-400 font-semibold">2.</span>
                    <span>Add this configuration to your mcpServers:</span>
                  </li>
                </ol>
                <div className="mt-3 p-4 rounded-lg bg-black/50 border border-white/10 font-mono text-xs text-gray-300 overflow-x-auto">
                  <pre>{`{
  "mcpServers": {
    "escreve-ai": {
      "command": "mcp-remote",
      "args": ["--api-key", "YOUR_API_KEY"]
    }
  }
}`}</pre>
                </div>
              </div>
            </div>
          </div>
        );

      case 'subscription':
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-white mb-6">Assinatura</h2>
            </div>

            <div className="p-6 rounded-2xl bg-gradient-to-br from-purple-500/10 to-blue-500/10 border border-purple-500/20">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-2xl font-bold text-white mb-1">Escreve.AI Free</h3>
                  <p className="text-gray-400">Plano atual</p>
                </div>
                <div className="px-4 py-2 rounded-full bg-gradient-to-r from-purple-500/20 to-blue-500/20 border border-purple-500/30">
                  <span className="text-purple-400 font-semibold">FREE</span>
                </div>
              </div>

              <div className="space-y-2 mb-6">
                <div className="flex items-center gap-2 text-gray-300">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-green-500">
                    <path d="M20 6 9 17l-5-5"></path>
                  </svg>
                  <span>Tarefas ilimitadas</span>
                </div>
                <div className="flex items-center gap-2 text-gray-300">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-green-500">
                    <path d="M20 6 9 17l-5-5"></path>
                  </svg>
                  <span>Até 5 projetos</span>
                </div>
                <div className="flex items-center gap-2 text-gray-300">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-green-500">
                    <path d="M20 6 9 17l-5-5"></path>
                  </svg>
                  <span>Chat com IA básico</span>
                </div>
              </div>

              <Button variant="primary" size="lg" className="w-full">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2v20M2 12h20"></path>
                </svg>
                Upgrade to Pro
              </Button>
            </div>

            <div className="p-6 rounded-2xl bg-white/5 border border-white/10">
              <h3 className="text-xl font-bold text-white mb-4">Escreve.AI Pro</h3>
              <div className="space-y-2 mb-4">
                <div className="flex items-center gap-2 text-gray-300">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-purple-500">
                    <path d="M20 6 9 17l-5-5"></path>
                  </svg>
                  <span>Tudo do Free, mais:</span>
                </div>
                <div className="flex items-center gap-2 text-gray-300">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-purple-500">
                    <path d="M20 6 9 17l-5-5"></path>
                  </svg>
                  <span>Projetos ilimitados</span>
                </div>
                <div className="flex items-center gap-2 text-gray-300">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-purple-500">
                    <path d="M20 6 9 17l-5-5"></path>
                  </svg>
                  <span>Chat com IA avançado (GPT-4)</span>
                </div>
                <div className="flex items-center gap-2 text-gray-300">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-purple-500">
                    <path d="M20 6 9 17l-5-5"></path>
                  </svg>
                  <span>Integrações avançadas (Todoist, Calendar)</span>
                </div>
                <div className="flex items-center gap-2 text-gray-300">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-purple-500">
                    <path d="M20 6 9 17l-5-5"></path>
                  </svg>
                  <span>Suporte prioritário</span>
                </div>
              </div>
              <p className="text-3xl font-bold text-white mb-4">
                R$ 29,90<span className="text-gray-400 text-base font-normal">/mês</span>
              </p>
            </div>
          </div>
        );

      case 'calendar':
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-white mb-6">Integração com Calendário</h2>
            </div>

            <div className="p-6 rounded-2xl bg-white/5 border border-white/10 text-center">
              <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mx-auto mb-4 text-gray-500">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                <line x1="16" y1="2" x2="16" y2="6"></line>
                <line x1="8" y1="2" x2="8" y2="6"></line>
                <line x1="3" y1="10" x2="21" y2="10"></line>
              </svg>
              <h3 className="text-xl font-semibold text-white mb-2">Conecte seu Calendário</h3>
              <p className="text-gray-400 mb-6">Sincronize suas tarefas e compromissos com Google Calendar ou Outlook</p>
              <Button variant="primary" size="md">
                Conectar Calendário
              </Button>
              <p className="text-xs text-gray-500 mt-4">Disponível apenas no plano Pro</p>
            </div>
          </div>
        );

      case 'todoist':
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-white mb-6">Integração com Todoist</h2>
            </div>

            <div className="p-6 rounded-2xl bg-white/5 border border-white/10 text-center">
              <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mx-auto mb-4 text-gray-500">
                <path d="M20 6 9 17l-5-5"></path>
              </svg>
              <h3 className="text-xl font-semibold text-white mb-2">Conecte seu Todoist</h3>
              <p className="text-gray-400 mb-6">Importe e sincronize suas tarefas do Todoist</p>
              <Button variant="primary" size="md">
                Conectar Todoist
              </Button>
              <p className="text-xs text-gray-500 mt-4">Disponível apenas no plano Pro</p>
            </div>
          </div>
        );

      case 'microphone':
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-white mb-6">Configurações de Microfone</h2>
            </div>

            <div className="p-6 rounded-2xl bg-white/5 border border-white/10 text-center">
              <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mx-auto mb-4 text-gray-500">
                <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"></path>
                <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
                <line x1="12" y1="19" x2="12" y2="22"></line>
              </svg>
              <h3 className="text-xl font-semibold text-white mb-2">Entrada de Voz</h3>
              <p className="text-gray-400 mb-6">Configure o microfone para adicionar tarefas e notas por voz</p>
              <Button variant="primary" size="md">
                Testar Microfone
              </Button>
              <p className="text-xs text-gray-500 mt-4">Em breve: Transcrição automática com IA</p>
            </div>
          </div>
        );

      case 'data':
        return (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-white mb-6">Gerenciamento de Dados</h2>
            </div>

            <div className="space-y-4">
              <div className="p-6 rounded-2xl bg-white/5 border border-white/10">
                <div className="flex items-start gap-4">
                  <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-blue-500">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                      <polyline points="7 10 12 15 17 10"></polyline>
                      <line x1="12" y1="15" x2="12" y2="3"></line>
                    </svg>
                  </div>
                  <div className="flex-1">
                    <h3 className="text-white font-semibold mb-2">Exportar Dados</h3>
                    <p className="text-gray-400 text-sm mb-4">
                      Faça backup de todas as suas tarefas, projetos, conversas e notas em formato JSON
                    </p>
                    <Button variant="secondary" size="md" onClick={handleExportData}>
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                        <polyline points="7 10 12 15 17 10"></polyline>
                        <line x1="12" y1="15" x2="12" y2="3"></line>
                      </svg>
                      Exportar Dados
                    </Button>
                  </div>
                </div>
              </div>

              <div className="p-6 rounded-2xl bg-white/5 border border-white/10">
                <div className="flex items-start gap-4">
                  <div className="p-3 rounded-xl bg-green-500/10 border border-green-500/20">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-green-500">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                      <polyline points="17 8 12 3 7 8"></polyline>
                      <line x1="12" y1="3" x2="12" y2="15"></line>
                    </svg>
                  </div>
                  <div className="flex-1">
                    <h3 className="text-white font-semibold mb-2">Importar Dados</h3>
                    <p className="text-gray-400 text-sm mb-4">
                      Restaure seus dados de um backup anterior ou migre de outro sistema
                    </p>
                    <Button variant="secondary" size="md" onClick={handleImportData}>
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                        <polyline points="17 8 12 3 7 8"></polyline>
                        <line x1="12" y1="3" x2="12" y2="15"></line>
                      </svg>
                      Importar Dados
                    </Button>
                  </div>
                </div>
              </div>

              <div className="p-6 rounded-2xl bg-red-500/10 border border-red-500/20">
                <div className="flex items-start gap-4">
                  <div className="p-3 rounded-xl bg-red-500/20 border border-red-500/30">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-red-500">
                      <path d="M3 6h18"></path>
                      <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path>
                      <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path>
                    </svg>
                  </div>
                  <div className="flex-1">
                    <h3 className="text-white font-semibold mb-2">Zona de Perigo</h3>
                    <p className="text-gray-400 text-sm mb-4">
                      Ações irreversíveis. Use com cuidado.
                    </p>
                    <Button
                      variant="ghost"
                      size="md"
                      className="border border-red-500/30 text-red-500 hover:bg-red-500/10"
                      onClick={() => {
                        if (confirm('Tem certeza que deseja apagar TODOS os dados? Esta ação não pode ser desfeita!')) {
                          localStorage.clear();
                          alert('Todos os dados foram apagados.');
                          window.location.reload();
                        }
                      }}
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 6h18"></path>
                        <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path>
                        <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path>
                      </svg>
                      Apagar Todos os Dados
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  const menuItems = [
    { id: 'general' as SettingsSection, label: 'General', icon: (
      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"></path>
        <circle cx="12" cy="12" r="3"></circle>
      </svg>
    )},
    { id: 'mcp' as SettingsSection, label: 'MCP Setup', icon: (
      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
      </svg>
    )},
    { id: 'subscription' as SettingsSection, label: 'Subscription', icon: (
      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect>
        <line x1="1" y1="10" x2="23" y2="10"></line>
      </svg>
    )},
    { id: 'calendar' as SettingsSection, label: 'Calendar', icon: (
      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
        <line x1="16" y1="2" x2="16" y2="6"></line>
        <line x1="8" y1="2" x2="8" y2="6"></line>
        <line x1="3" y1="10" x2="21" y2="10"></line>
      </svg>
    )},
    { id: 'todoist' as SettingsSection, label: 'Todoist', icon: (
      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 6 9 17l-5-5"></path>
      </svg>
    )},
    { id: 'microphone' as SettingsSection, label: 'Microphone', icon: (
      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"></path>
        <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
        <line x1="12" y1="19" x2="12" y2="22"></line>
      </svg>
    )},
    { id: 'data' as SettingsSection, label: 'Data', icon: (
      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <ellipse cx="12" cy="5" rx="9" ry="3"></ellipse>
        <path d="M3 5v14c0 1.66 4.03 3 9 3s9-1.34 9-3V5"></path>
        <path d="M3 12c0 1.66 4.03 3 9 3s9-1.34 9-3"></path>
      </svg>
    )},
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div className="w-full h-full max-w-7xl max-h-[90vh] bg-[#09090B] rounded-2xl shadow-2xl flex overflow-hidden border border-white/10">
        {/* Sidebar */}
        <div className="w-64 bg-[#1A1A1D] border-r border-white/10 flex flex-col">
          <div className="p-6 border-b border-white/10">
            <h2 className="text-xl font-bold text-white">Configurações</h2>
          </div>

          <nav className="flex-1 p-4 overflow-y-auto">
            <ul className="space-y-1">
              {menuItems.map((item) => (
                <li key={item.id}>
                  <button
                    onClick={() => setActiveSection(item.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
                      activeSection === item.id
                        ? 'bg-gradient-to-r from-purple-500/20 to-blue-500/20 text-white border border-purple-500/30'
                        : 'text-gray-400 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    {item.icon}
                    <span className="font-medium">{item.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          <div className="p-4 border-t border-white/10">
            <Button variant="ghost" size="sm" onClick={onClose} className="w-full">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 6 6 18"></path>
                <path d="m6 6 12 12"></path>
              </svg>
              Fechar
            </Button>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 bg-[#09090B] overflow-y-auto">
          <div className="p-8">
            {renderSectionContent()}
          </div>
        </div>

        {/* Close Button (Top Right) */}
        <button
          onClick={onClose}
          className="absolute top-6 right-6 p-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-all duration-200"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 6 6 18"></path>
            <path d="m6 6 12 12"></path>
          </svg>
        </button>
      </div>
    </div>
  );
};

export default SettingsModal;
