import React, { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/router';
import { useSession } from '../contexts/SessionContext';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth } from '../utils/firebase';
import { getTasks, getProjects, getHabits, getUserContext, addTask, addIdea, addNote, Task, Habit } from '../utils/storage';
import { useRefresh } from '../contexts/RefreshContext';
import ReactMarkdown from 'react-markdown';
import { triggerChatMessageWorkflow, triggerTaskCreatedWorkflow } from '../utils/workflowEngine';
import { MODELS as AVAILABLE_MODELS } from '../utils/models';

// Available models for selection mapped to AgentScreen format
const MODELS = AVAILABLE_MODELS.map(model => ({
  id: model.id,
  name: model.displayName,
  icon: model.name.includes('Haiku') ? '🌸' : model.name.includes('Sonnet') ? '🎭' : '👑'
}));

// Enhanced quick suggestions with categories
const QUICK_SUGGESTIONS = [
  { text: 'Criar tarefa', icon: '✅', prompt: 'Criar uma nova tarefa: ', category: 'create' },
  { text: 'Minhas tarefas', icon: '📋', prompt: 'Mostre minhas tarefas pendentes', category: 'view' },
  { text: 'Nova ideia', icon: '💡', prompt: 'Quero anotar uma ideia: ', category: 'create' },
  { text: 'Lembrete', icon: '⏰', prompt: 'Me lembre de ', category: 'create' },
  { text: 'Análise', icon: '📊', prompt: 'Como está minha produtividade esta semana?', category: 'analytics' },
  { text: 'Priorizar', icon: '🎯', prompt: 'Me ajude a priorizar minhas tarefas', category: 'productivity' },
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

interface ProactiveNotification {
  id: string;
  type: 'overdue' | 'deadline' | 'suggestion' | 'achievement';
  title: string;
  message: string;
  priority: 'low' | 'medium' | 'high';
  actionable?: boolean;
}

const AgentScreen: React.FC = () => {
  const router = useRouter();
  const { chat: chatId } = router.query;
  const { sessionId } = useSession();
  const [user] = useAuthState(auth);
  const { triggerRefresh } = useRefresh();

  // Data states
  const [tasks, setTasks] = useState<Task[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [userContext, setUserContext] = useState<any>(null);

  // Chat states
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedModel, setSelectedModel] = useState(MODELS[0].id);
  const [showModelDropdown, setShowModelDropdown] = useState(false);
  const [executedActions, setExecutedActions] = useState<string[]>([]);

  // Proactive features
  const [notifications, setNotifications] = useState<ProactiveNotification[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);

  // Refs
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Load chat conversation from sessionStorage when chatId changes
  useEffect(() => {
    if (chatId && typeof chatId === 'string') {
      try {
        const savedMessages = sessionStorage.getItem(`assistant_messages_${chatId}`);
        if (savedMessages) {
          const parsedMessages = JSON.parse(savedMessages);
          setMessages(parsedMessages);
        }
      } catch (error) {
        console.error('Error loading chat messages:', error);
      }
    }
  }, [chatId]);

  // Fetch all data for context
  useEffect(() => {
    const fetchData = async () => {
      if (user?.uid) {
        try {
          const [allTasks, allHabits, context] = await Promise.all([
            getTasks(),
            getHabits(),
            getUserContext(user.uid),
          ]);

          setTasks((allTasks as Task[]).filter((t: Task) => !t.completed));
          setHabits(allHabits as Habit[]);
          setUserContext(context);

          // Generate proactive notifications
          generateNotifications(allTasks as Task[]);
        } catch (error) {
          console.error('Error fetching data:', error);
        }
      }
    };
    fetchData();
  }, [user?.uid, sessionId]);

  // Generate proactive notifications based on tasks
  const generateNotifications = (allTasks: Task[]) => {
    const now = new Date();
    const newNotifications: ProactiveNotification[] = [];

    // Check for overdue tasks
    const overdueTasks = allTasks.filter(t =>
      !t.completed && t.dueDate && new Date(t.dueDate) < now
    );

    if (overdueTasks.length > 0) {
      newNotifications.push({
        id: 'overdue',
        type: 'overdue',
        title: 'Tarefas Atrasadas',
        message: `Você tem ${overdueTasks.length} tarefa(s) atrasada(s)`,
        priority: 'high',
        actionable: true,
      });
    }

    // Check for tasks due today
    const todayTasks = allTasks.filter(t => {
      if (!t.dueDate || t.completed) return false;
      const dueDate = new Date(t.dueDate);
      return dueDate.toDateString() === now.toDateString();
    });

    if (todayTasks.length > 0) {
      newNotifications.push({
        id: 'today',
        type: 'deadline',
        title: 'Tarefas para Hoje',
        message: `${todayTasks.length} tarefa(s) vencem hoje`,
        priority: 'medium',
        actionable: true,
      });
    }

    // Achievement notification
    const completedToday = allTasks.filter(t => {
      if (!t.completed) return false;
      const createdDate = new Date(t.createdAt);
      return createdDate.toDateString() === now.toDateString();
    });

    if (completedToday.length >= 5) {
      newNotifications.push({
        id: 'achievement',
        type: 'achievement',
        title: 'Parabéns! 🎉',
        message: `Você completou ${completedToday.length} tarefas hoje!`,
        priority: 'low',
      });
    }

    setNotifications(newNotifications);
  };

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
              checklist: action.data.checklist?.map((item: string, idx: number) => ({
                id: `cl_${idx}`,
                content: item,
                completed: false,
              })),
              isFocusOfDay: action.data.isFocusOfDay || false,
            };
            const taskRef = await addTask(newTask, user?.uid);
            executed.push(`✅ Tarefa "${action.data.title}" criada`);

            // Trigger workflow para task_created
            if (user?.uid) {
              triggerTaskCreatedWorkflow(user.uid, { ...newTask, id: taskRef.id }).catch(err =>
                console.error('Erro ao executar workflow task_created:', err)
              );
            }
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
              savedByAI: true,
            });
            executed.push(`📝 Nota salva`);
            break;

          case 'suggestion':
            // Display suggestion in UI
            executed.push(`💡 ${action.data.title}`);
            break;

          case 'insight':
            // Display insight
            executed.push(`📊 ${action.data.title}: ${action.data.metric}`);
            break;
        }
      } catch (error) {
        console.error('Error executing action:', error);
      }
    }

    if (executed.length > 0) {
      setExecutedActions(executed);
      triggerRefresh();
      // Refresh tasks
      const allTasks = await getTasks();
      setTasks((allTasks as Task[]).filter((t: Task) => !t.completed));
      // Clear after 4 seconds
      setTimeout(() => setExecutedActions([]), 4000);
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
          habits: habits,
          userContext: userContext,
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

      // Trigger workflows para chat_message_sent
      if (user?.uid) {
        triggerChatMessageWorkflow(user.uid, messageToSend).catch(err =>
          console.error('Erro ao executar workflow:', err)
        );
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

  const handleNotificationClick = (notification: ProactiveNotification) => {
    if (notification.actionable) {
      switch (notification.type) {
        case 'overdue':
          handleSendMessage('Mostre minhas tarefas atrasadas e me ajude a priorizá-las');
          break;
        case 'deadline':
          handleSendMessage('Quais tarefas vencem hoje?');
          break;
      }
    }
    setShowNotifications(false);
  };

  const dismissNotification = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const getModelInfo = () => MODELS.find(m => m.id === selectedModel) || MODELS[0];

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'text-red-400 bg-red-500/20 border-red-500/30';
      case 'medium': return 'text-yellow-400 bg-yellow-500/20 border-yellow-500/30';
      default: return 'text-green-400 bg-green-500/20 border-green-500/30';
    }
  };

  return (
    <div className="flex flex-col h-full bg-black">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center">
            <span className="text-white text-sm">V</span>
          </div>
          <div>
            <span className="text-white font-medium">Vectal</span>
            <span className="text-xs text-gray-500 ml-2">Assistente de Tarefas</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Notifications */}
          {notifications.length > 0 && (
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-all relative"
                title="Notificações"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"></path>
                  <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"></path>
                </svg>
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                  {notifications.length}
                </span>
              </button>

              {showNotifications && (
                <div className="absolute right-0 top-full mt-2 w-72 bg-[#1A1A1D] border border-white/10 rounded-xl shadow-xl z-50 overflow-hidden">
                  <div className="p-3 border-b border-white/10">
                    <span className="text-white font-medium text-sm">Notificações</span>
                  </div>
                  <div className="max-h-64 overflow-y-auto">
                    {notifications.map((notification) => (
                      <div
                        key={notification.id}
                        className={`p-3 border-b border-white/5 hover:bg-white/5 cursor-pointer transition-all ${getPriorityColor(notification.priority)}`}
                        onClick={() => handleNotificationClick(notification)}
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="font-medium text-sm">{notification.title}</p>
                            <p className="text-xs opacity-80 mt-0.5">{notification.message}</p>
                          </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              dismissNotification(notification.id);
                            }}
                            className="text-gray-500 hover:text-white p-1"
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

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

            <h2 className="text-2xl font-bold text-white mb-2">
              {userContext?.name ? `Olá, ${userContext.name}! 👋` : 'Olá! Sou o Vectal 👋'}
            </h2>
            <p className="text-gray-400 max-w-md mb-2">
              Seu assistente de produtividade inteligente. Posso criar tarefas, analisar sua produtividade, e muito mais.
            </p>

            {/* Quick stats */}
            {tasks.length > 0 && (
              <div className="flex gap-4 mb-6 text-sm">
                <div className="px-3 py-1.5 bg-purple-500/20 text-purple-400 rounded-lg">
                  {tasks.length} tarefas pendentes
                </div>
                {tasks.filter(t => t.importance === 'High' || t.importance === 'Max').length > 0 && (
                  <div className="px-3 py-1.5 bg-red-500/20 text-red-400 rounded-lg">
                    {tasks.filter(t => t.importance === 'High' || t.importance === 'Max').length} urgentes
                  </div>
                )}
              </div>
            )}

            {/* Quick Actions Grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 w-full max-w-lg">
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
                      {message.role === 'assistant' ? (
                        <div className="prose prose-invert prose-sm max-w-none">
                          <ReactMarkdown>{message.content}</ReactMarkdown>
                        </div>
                      ) : (
                        <p className="whitespace-pre-wrap">{message.content}</p>
                      )}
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
              placeholder="Digite sua mensagem... (ex: criar tarefa reunião amanhã às 14h)"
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

            {/* Message count and task stats */}
            <div className="flex items-center gap-3 text-xs text-gray-600">
              {tasks.length > 0 && (
                <span className="text-purple-400/70">{tasks.length} tarefas</span>
              )}
              {messages.length > 0 && (
                <span>{messages.length} mensagens</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AgentScreen;
