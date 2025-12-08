import React, { useState, useRef, useEffect } from 'react';
import { useSession } from '../contexts/SessionContext';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth } from '../utils/firebase';
import { getTasks, getProjects, addTask, addIdea, addNote, Task } from '../utils/storage';
import { useRefresh } from '../contexts/RefreshContext';

// Available models for selection
const MODELS = [
  { id: 'gpt-4o-mini', name: 'GPT-4o Mini', icon: '⚡' },
  { id: 'gpt-4o', name: 'GPT-4o', icon: '🧠' },
  { id: 'sonnet', name: 'Claude Sonnet', icon: '🎭' },
  { id: 'haiku', name: 'Claude Haiku', icon: '🌸' },
];

// Quick suggestions
const QUICK_SUGGESTIONS = [
  { text: 'Criar tarefa', icon: '✅', prompt: 'Criar uma nova tarefa: ' },
  { text: 'Minhas tarefas', icon: '📋', prompt: 'Mostre minhas tarefas pendentes' },
  { text: 'Nova ideia', icon: '💡', prompt: 'Quero anotar uma ideia: ' },
  { text: 'Lembrete', icon: '⏰', prompt: 'Me lembre de ' },
];

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  actions?: any[];
  suggestions?: string[];
  timestamp?: Date;
}

interface APIResponse {
  response: string;
  actions?: any[];
  suggestions?: string[];
  error?: string;
}

const AgentScreen: React.FC = () => {
  const { sessionId } = useSession();
  const [user] = useAuthState(auth);
  const { triggerRefresh } = useRefresh();
  const [tasks, setTasks] = useState<any[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedModel, setSelectedModel] = useState(MODELS[0].id);
  const [showModelDropdown, setShowModelDropdown] = useState(false);
  const [executedActions, setExecutedActions] = useState<string[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Fetch tasks for context
  useEffect(() => {
    const fetchTasks = async () => {
      if (user?.uid) {
        const allTasks = await getTasks();
        setTasks(allTasks.filter((t: any) => t.userId === user.uid));
      }
    };
    fetchTasks();
  }, [user?.uid, sessionId]);

  // Execute actions from AI response
  const executeActions = async (actions: any[]) => {
    const executed: string[] = [];

    for (const action of actions) {
      try {
        switch (action.type) {
          case 'create_task':
            const newTask: Task = {
              id: '',
              title: action.data.title,
              description: action.data.description || '',
              completed: false,
              createdAt: new Date().toISOString(),
              dueDate: action.data.dueDate,
              importance: action.data.importance || 'Med',
            };
            await addTask(newTask);
            executed.push(`✅ Tarefa "${action.data.title}" criada`);
            break;

          case 'create_idea':
            await addIdea({
              content: action.data.content,
              createdAt: new Date().toISOString(),
            });
            executed.push(`💡 Ideia salva`);
            break;

          case 'create_note':
            await addNote({
              content: action.data.content,
              createdAt: new Date().toISOString(),
            });
            executed.push(`📝 Nota salva`);
            break;
        }
      } catch (error) {
        console.error('Error executing action:', error);
      }
    }

    if (executed.length > 0) {
      setExecutedActions(executed);
      triggerRefresh();
      // Clear after 3 seconds
      setTimeout(() => setExecutedActions([]), 3000);
    }
  };

  const handleSendMessage = async (customMessage?: string) => {
    const messageToSend = customMessage || inputMessage;
    if (!messageToSend.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      role: 'user',
      content: messageToSend.trim(),
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...messages, userMessage].map(m => ({
            role: m.role,
            content: m.content,
          })),
          model: selectedModel,
          tasks: tasks,
        }),
      });

      const data: APIResponse = await response.json();

      const assistantMessage: ChatMessage = {
        role: 'assistant',
        content: data.response || 'Desculpe, não consegui processar sua mensagem.',
        actions: data.actions,
        suggestions: data.suggestions,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, assistantMessage]);

      // Execute actions if any
      if (data.actions && data.actions.length > 0) {
        await executeActions(data.actions);
      }

    } catch (error) {
      console.error('Error sending message:', error);
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'Desculpe, ocorreu um erro. Tente novamente.',
        timestamp: new Date(),
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleSuggestionClick = (suggestion: string) => {
    if (suggestion.endsWith(': ')) {
      setInputMessage(suggestion);
      inputRef.current?.focus();
    } else {
      handleSendMessage(suggestion);
    }
  };

  const handleNewChat = () => {
    setMessages([]);
    setInputMessage('');
    inputRef.current?.focus();
  };

  const getModelInfo = () => MODELS.find(m => m.id === selectedModel) || MODELS[0];

  return (
    <div className="flex flex-col h-full bg-black">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center">
            <span className="text-white text-sm">V</span>
          </div>
          <span className="text-white font-medium">Vectal</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleNewChat}
            className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-all"
            title="Nova conversa"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14"></path>
              <path d="M12 5v14"></path>
            </svg>
          </button>
        </div>
      </div>

      {/* Executed Actions Toast */}
      {executedActions.length > 0 && (
        <div className="absolute top-20 left-1/2 transform -translate-x-1/2 z-50 animate-fade-in">
          <div className="bg-green-500/20 border border-green-500/30 rounded-lg px-4 py-2 backdrop-blur-sm">
            {executedActions.map((action, i) => (
              <div key={i} className="text-green-400 text-sm">{action}</div>
            ))}
          </div>
        </div>
      )}

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-4">
            {/* Welcome Animation */}
            <div className="relative mb-6">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center animate-pulse">
                <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                </svg>
              </div>
              <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center border-2 border-black">
                <span className="text-xs">✓</span>
              </div>
            </div>

            <h2 className="text-2xl font-bold text-white mb-2">Olá! Sou o Vectal 👋</h2>
            <p className="text-gray-400 max-w-md mb-8">
              Seu assistente de produtividade. Posso criar tarefas, lembretes, anotar ideias e muito mais.
            </p>

            {/* Quick Actions Grid */}
            <div className="grid grid-cols-2 gap-3 w-full max-w-md">
              {QUICK_SUGGESTIONS.map((suggestion, i) => (
                <button
                  key={i}
                  onClick={() => handleSuggestionClick(suggestion.prompt)}
                  className="flex items-center gap-3 p-4 bg-[#1A1A1D] hover:bg-[#232326] border border-white/10 rounded-xl transition-all group"
                >
                  <span className="text-2xl group-hover:scale-110 transition-transform">{suggestion.icon}</span>
                  <span className="text-white text-sm font-medium">{suggestion.text}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`max-w-[85%] ${message.role === 'user' ? '' : 'flex gap-3'}`}>
                  {message.role === 'assistant' && (
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex-shrink-0 flex items-center justify-center">
                      <span className="text-white text-xs">V</span>
                    </div>
                  )}
                  <div>
                    <div
                      className={`rounded-2xl px-4 py-3 ${
                        message.role === 'user'
                          ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white'
                          : 'bg-[#1A1A1D] text-white border border-white/10'
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{message.content}</p>
                    </div>

                    {/* Inline Suggestions */}
                    {message.suggestions && message.suggestions.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-2">
                        {message.suggestions.map((suggestion, i) => (
                          <button
                            key={i}
                            onClick={() => handleSuggestionClick(suggestion)}
                            className="px-3 py-1.5 text-xs bg-purple-500/20 hover:bg-purple-500/30 text-purple-400 rounded-full border border-purple-500/30 transition-all"
                          >
                            {suggestion}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex justify-start">
                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex-shrink-0 flex items-center justify-center">
                    <span className="text-white text-xs">V</span>
                  </div>
                  <div className="bg-[#1A1A1D] rounded-2xl px-4 py-3 border border-white/10">
                    <div className="flex items-center gap-1">
                      <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                      <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                      <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 border-t border-white/10">
        <div className="bg-[#1A1A1D] rounded-2xl border border-white/10 overflow-hidden">
          {/* Input row */}
          <div className="flex items-center px-4 py-3">
            <input
              ref={inputRef}
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Digite sua mensagem..."
              className="flex-1 bg-transparent text-white placeholder-gray-500 focus:outline-none"
              disabled={isLoading}
            />

            {/* Send button */}
            <button
              onClick={() => handleSendMessage()}
              disabled={isLoading || !inputMessage.trim()}
              className={`p-2.5 rounded-full transition-all ${
                inputMessage.trim() && !isLoading
                  ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white hover:opacity-90'
                  : 'bg-gray-700 text-gray-500'
              }`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m5 12 7-7 7 7"></path>
                <path d="M12 19V5"></path>
              </svg>
            </button>
          </div>

          {/* Model selector row */}
          <div className="flex items-center justify-between px-4 py-2 border-t border-white/5">
            {/* Model dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowModelDropdown(!showModelDropdown)}
                className="flex items-center gap-2 px-3 py-1.5 text-sm text-gray-400 hover:text-white transition-colors rounded-lg hover:bg-white/5"
              >
                <span>{getModelInfo().icon}</span>
                <span>{getModelInfo().name}</span>
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m6 9 6 6 6-6"></path>
                </svg>
              </button>

              {showModelDropdown && (
                <div className="absolute bottom-full left-0 mb-2 w-48 bg-[#1A1A1D] border border-white/10 rounded-lg shadow-xl overflow-hidden z-50">
                  {MODELS.map((model) => (
                    <button
                      key={model.id}
                      onClick={() => {
                        setSelectedModel(model.id);
                        setShowModelDropdown(false);
                      }}
                      className={`w-full flex items-center gap-3 text-left px-4 py-2.5 text-sm transition-colors ${
                        selectedModel === model.id
                          ? 'bg-purple-600/20 text-purple-400'
                          : 'text-gray-300 hover:bg-white/5'
                      }`}
                    >
                      <span>{model.icon}</span>
                      <span>{model.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Message count */}
            <span className="text-xs text-gray-600">
              {messages.length > 0 && `${messages.length} mensagens`}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AgentScreen;
