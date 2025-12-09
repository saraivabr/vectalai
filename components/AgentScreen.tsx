import React, { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/router';
import { useSession } from '../contexts/SessionContext';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth } from '../utils/firebase';
import { getTasks, getHabits, getUserContext, addTask, addIdea, addNote, Task, Habit } from '../utils/storage';
import { useRefresh } from '../contexts/RefreshContext';
import ReactMarkdown from 'react-markdown';
import { triggerChatMessageWorkflow, triggerTaskCreatedWorkflow } from '../utils/workflowEngine';

const DEFAULT_MODEL = 'openai/gpt-5-nano';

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
  const selectedModel = DEFAULT_MODEL;
  const [executedActions, setExecutedActions] = useState<string[]>([]);

  // Refs
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Load chat conversation from localStorage when chatId changes
  useEffect(() => {
    if (chatId && typeof chatId === 'string') {
      try {
        const savedMessages = localStorage.getItem(`assistant_messages_${chatId}`);
        if (savedMessages) {
          const parsedMessages = JSON.parse(savedMessages);
          setMessages(parsedMessages);
        }
      } catch (error) {
        console.error('Error loading chat messages:', error);
      }
    }
  }, [chatId]);

  // Save messages to localStorage whenever they change
  useEffect(() => {
    if (chatId && typeof chatId === 'string' && messages.length > 0) {
      try {
        localStorage.setItem(`assistant_messages_${chatId}`, JSON.stringify(messages));
      } catch (error) {
        console.error('Error saving chat messages:', error);
      }
    }
  }, [messages, chatId]);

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
        } catch (error) {
          console.error('Error fetching data:', error);
        }
      }
    };
    fetchData();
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
              checklist: action.data.checklist?.map((item: string, idx: number) => ({
                id: `cl_${idx}`,
                content: item,
                completed: false,
              })),
              isFocusOfDay: action.data.isFocusOfDay || false,
            };
            const taskRef = await addTask(newTask, user?.uid);
            executed.push(`Tarefa "${action.data.title}" criada`);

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
            executed.push(`Ideia salva`);
            break;

          case 'create_note':
            await addNote({
              content: action.data.content,
              createdAt: new Date().toISOString(),
              savedByAI: true,
            });
            executed.push(`Nota salva`);
            break;

          case 'suggestion':
            executed.push(`${action.data.title}`);
            break;

          case 'insight':
            executed.push(`${action.data.title}: ${action.data.metric}`);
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

  const handleNewChat = () => {
    setMessages([]);
    setInputMessage('');
    inputRef.current?.focus();
  };

  return (
    <div className="flex flex-col h-full bg-[#09090B]">
      {/* Minimal Header */}
      <div className="flex items-center justify-between px-6 py-4">
        <h1 className="text-sm font-medium text-white/60">Assistente</h1>
        <button
          onClick={handleNewChat}
          className="text-white/40 hover:text-white/80 transition-colors"
          title="Nova conversa"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12h14"></path>
            <path d="M12 5v14"></path>
          </svg>
        </button>
      </div>

      {/* Success Toast */}
      {executedActions.length > 0 && (
        <div className="absolute top-20 left-1/2 transform -translate-x-1/2 z-50">
          <div className="bg-white/5 rounded-lg px-4 py-3 backdrop-blur-sm border border-white/10">
            {executedActions.map((action, i) => (
              <div key={i} className="text-white/90 text-sm">{action}</div>
            ))}
          </div>
        </div>
      )}

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto px-6 pb-6">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full max-w-2xl mx-auto">
            <h2 className="text-3xl font-semibold text-white mb-3">
              {userContext?.name ? `Olá, ${userContext.name}` : 'Olá'}
            </h2>
            <p className="text-white/40 text-lg">
              Como posso ajudar?
            </p>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto space-y-6 pt-6">
            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`max-w-[80%] ${message.role === 'assistant' ? 'space-y-2' : ''}`}>
                  <div
                    className={`rounded-2xl px-5 py-3 ${
                      message.role === 'user'
                        ? 'bg-white text-black'
                        : 'bg-white/5 text-white'
                    }`}
                  >
                    {message.role === 'assistant' ? (
                      <div className="prose prose-invert prose-sm max-w-none [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">
                        <ReactMarkdown>{message.content}</ReactMarkdown>
                      </div>
                    ) : (
                      <p className="whitespace-pre-wrap">{message.content}</p>
                    )}
                  </div>

                  {/* Inline Suggestions */}
                  {message.suggestions && message.suggestions.length > 0 && (
                    <div className="flex flex-wrap gap-2 pl-1">
                      {message.suggestions.map((suggestion, i) => (
                        <button
                          key={i}
                          onClick={() => handleSendMessage(suggestion)}
                          className="px-3 py-1.5 text-sm text-white/60 hover:text-white hover:bg-white/5 rounded-lg transition-colors"
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-white/5 rounded-2xl px-5 py-4">
                  <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 bg-white/40 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                    <div className="w-2 h-2 bg-white/40 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                    <div className="w-2 h-2 bg-white/40 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="px-6 pb-6">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center gap-3 bg-white/5 rounded-2xl px-5 py-4 focus-within:bg-white/[0.07] transition-colors">
            <input
              ref={inputRef}
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Enviar mensagem"
              className="flex-1 bg-transparent text-white placeholder-white/40 focus:outline-none text-[15px]"
              disabled={isLoading}
            />

            <button
              onClick={() => handleSendMessage()}
              disabled={isLoading || !inputMessage.trim()}
              className={`p-2 rounded-lg transition-all ${
                inputMessage.trim() && !isLoading
                  ? 'text-white hover:bg-white/10'
                  : 'text-white/20'
              }`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m5 12 7-7 7 7"></path>
                <path d="M12 19V5"></path>
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AgentScreen;
