import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage, sendChatMessage } from '../utils/ai';
import {
  Task, Project, Note, Idea,
  getTasks, addTask, updateTask, deleteTask,
  getProjects, addProject, updateProject, deleteProject,
  getNotes, addNote, updateNote, deleteNote,
  getIdeas, addIdea, updateIdea, deleteIdea,
  getUserContext,
  addFeedback
} from '../utils/storage';
import { auth } from '../utils/firebase';
import Button from './UI/Button';
import { copyToClipboard } from '../utils/clipboard';
import { useRefresh } from '../contexts/RefreshContext';
import Image from 'next/image';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { MODELS } from '../utils/models';

interface ChatScreenProps {}

const ChatScreen: React.FC<ChatScreenProps> = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [currentMode, setCurrentMode] = useState<'chat' | 'agent' | 'deep-research'>('chat');
  const [showModelDropdown, setShowModelDropdown] = useState(false);
  const [selectedModel, setSelectedModel] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('selectedModel');
      return saved || 'Claude Haiku 4.5';
    }
    return 'Claude Haiku 4.5';
  });
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { triggerRefresh } = useRefresh();
  const [hasShownProactiveMessage, setHasShownProactiveMessage] = useState(false);
  const [feedbackGiven, setFeedbackGiven] = useState<Record<string, 'up' | 'down'>>({});
  const [isListening, setIsListening] = useState(false);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleAgentCommand = async (command: string): Promise<string> => {
    const lowerCommand = command.toLowerCase();
    let agentResponse = '';

    const generateClarificationMessage = async (itemType: string, searchTerm: string) => {
      let items: any[] = [];
      if (itemType === 'task') items = await getTasks();
      else if (itemType === 'project') items = await getProjects();
      else if (itemType === 'note') items = await getNotes();
      else if (itemType === 'idea') items = await getIdeas();

      const matchingItems = items.filter((item: any) => {
        const content = itemType === 'task' ? item.title :
                       itemType === 'project' ? item.name :
                       item.content;
        return content.toLowerCase().includes(searchTerm.toLowerCase());
      });

      if (matchingItems.length === 0) {
        return `Nenhum(a) ${itemType === 'task' ? 'tarefa' : itemType === 'project' ? 'projeto' : itemType === 'note' ? 'nota' : 'ideia'} encontrado(a) contendo "${searchTerm}".`;
      }

      if (matchingItems.length === 1) {
        const item = matchingItems[0];
        const content = itemType === 'task' ? (item as any).title :
                       itemType === 'project' ? (item as any).name :
                       (item as any).content;
        return `Encontrei um(a) ${itemType === 'task' ? 'tarefa' : itemType === 'project' ? 'projeto' : itemType === 'note' ? 'nota' : 'ideia'} correspondente: "${content}".`;
      }

      const itemList = matchingItems.map((item: any) => {
        const content = itemType === 'task' ? item.title :
                       itemType === 'project' ? item.name :
                       item.content;
        return `- "${content}"`;
      }).join('\n');

      return `Encontrei ${matchingItems.length} itens:\n${itemList}`;
    };

    if (lowerCommand.startsWith('create task')) {
      const taskContent = command.substring('create task'.length).trim();
      if (taskContent) {
        const newTask: Task = { id: Date.now().toString(), title: taskContent, completed: false, createdAt: new Date().toISOString() };
        await addTask(newTask);
        agentResponse = `Tarefa "${taskContent}" criada com sucesso.`;
      } else {
        agentResponse = 'Por favor, forneça o conteúdo da tarefa.';
      }
    } else if (lowerCommand.startsWith('list tasks')) {
      const tasks = await getTasks();
      if (tasks.length > 0) {
        agentResponse = 'Suas tarefas:\n' + tasks.map((t: any) => `- ${t.title} [${t.completed ? 'Concluída' : 'Pendente'}]`).join('\n');
      } else {
        agentResponse = 'Você não tem tarefas.';
      }
    } else {
      agentResponse = 'Comandos disponíveis:\n\n- create task [nome]\n- list tasks\n- create project [nome]\n- list projects\n- create note [conteúdo]\n- list notes\n- create idea [conteúdo]\n- list ideas';
    }

    triggerRefresh();
    return agentResponse;
  };

  const handleSendMessage = async () => {
    if (inputMessage.trim() === '') return;

    const newUserMessage: ChatMessage = { role: 'user', content: inputMessage };
    setMessages((prevMessages) => [...prevMessages, newUserMessage]);
    setInputMessage('');
    setIsLoading(true);

    let assistantResponseContent: string;

    if (currentMode === 'agent') {
      assistantResponseContent = await handleAgentCommand(inputMessage);
    } else {
      try {
        const user = auth.currentUser;
        const [tasks, projects, notes, ideas, userContext] = await Promise.all([
          getTasks(),
          getProjects(),
          getNotes(),
          getIdeas(),
          user ? getUserContext(user.uid) : Promise.resolve(null)
        ]);
        const userData = { tasks, projects, notes, ideas, userContext };
        const currentModel = MODELS.find(m => m.name === selectedModel);
        const modelId = currentModel?.id || 'anthropic/claude-3.5-haiku';
        const response = await sendChatMessage(inputMessage, "chat", userData, modelId);
        assistantResponseContent = response;
      } catch (error) {
        console.error('Error sending message:', error);
        assistantResponseContent = 'Desculpe, não consegui obter uma resposta da IA.';
      }
    }

    const newAssistantMessage: ChatMessage = { role: 'assistant', content: assistantResponseContent };
    setMessages((prevMessages) => [...prevMessages, newAssistantMessage]);
    setIsLoading(false);
  };

  const toggleMode = () => {
    setCurrentMode((prevMode) => (prevMode === 'chat' ? 'agent' : 'chat'));
    setMessages([]);
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleFeedback = async (messageId: string, rating: 'up' | 'down', content: string) => {
    const user = auth.currentUser;
    if (!user) return;
    await addFeedback({
      messageId,
      rating,
      timestamp: new Date().toISOString(),
      userId: user.uid,
      messageContent: content.substring(0, 500)
    });
    setFeedbackGiven(prev => ({ ...prev, [messageId]: rating }));
  };

  const handleVoiceInput = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Navegador não suporta reconhecimento de voz');
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = 'pt-BR';
    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onresult = (e: any) => setInputMessage(prev => prev + ' ' + e.results[0][0].transcript);
    recognition.start();
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      // Handle file upload here
      console.log('Files selected:', files);
      // TODO: Implement file upload logic
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('selectedModel', selectedModel);
    }
  }, [selectedModel]);

  // Proactive agent: Suggest tasks when chat loads
  useEffect(() => {
    const showProactiveMessage = async () => {
      if (!hasShownProactiveMessage && messages.length === 0) {
        setHasShownProactiveMessage(true);
        setIsLoading(true);

        try {
          const tasks = await getTasks() as Task[];
          const today = new Date();
          today.setHours(0, 0, 0, 0);

          // Filter overdue tasks
          const overdueTasks = tasks.filter((task) => {
            if (!task.dueDate || task.completed) return false;
            const dueDate = new Date(task.dueDate);
            dueDate.setHours(0, 0, 0, 0);
            return dueDate < today;
          });

          // Filter tasks due today
          const tasksDueToday = tasks.filter((task) => {
            if (!task.dueDate || task.completed) return false;
            const dueDate = new Date(task.dueDate);
            dueDate.setHours(0, 0, 0, 0);
            return dueDate.getTime() === today.getTime();
          });

          // Filter high priority tasks
          const highPriorityTasks = tasks.filter((task) => {
            return !task.completed && (task.importance === 'High' || task.importance === 'Max');
          });

          let proactiveMessage = '';
          let suggestedTask: Task | null = null;

          // Priority: overdue > high priority > due today
          if (overdueTasks.length > 0) {
            suggestedTask = overdueTasks[0];
            const daysPastDue = Math.floor((today.getTime() - new Date(suggestedTask.dueDate!).getTime()) / (1000 * 60 * 60 * 24));
            proactiveMessage = `Olá! Vamos começar com **${suggestedTask.title}** — esta tarefa está atrasada há ${daysPastDue} dia${daysPastDue > 1 ? 's' : ''}. ${suggestedTask.description || 'Vamos colocá-la em dia!'}`;
          } else if (highPriorityTasks.length > 0) {
            suggestedTask = highPriorityTasks[0];
            proactiveMessage = `Olá! Vamos começar com **${suggestedTask.title}** — esta é uma tarefa de alta prioridade. ${suggestedTask.description || 'Vamos fazer progresso nela!'}`;
          } else if (tasksDueToday.length > 0) {
            suggestedTask = tasksDueToday[0];
            proactiveMessage = `Olá! Vamos começar com **${suggestedTask.title}** — esta tarefa vence hoje. ${suggestedTask.description || 'Vamos completá-la!'}`;
          } else if (tasks.filter((t: Task) => !t.completed).length > 0) {
            const incompleteTasks = tasks.filter((t: Task) => !t.completed);
            suggestedTask = incompleteTasks[0];
            proactiveMessage = `Olá! Vamos começar com **${suggestedTask.title}**. ${suggestedTask.description || 'Como posso ajudá-lo com esta tarefa?'}`;
          } else {
            proactiveMessage = 'Olá! Você está em dia com suas tarefas. Como posso ajudá-lo hoje?';
          }

          const newAssistantMessage: ChatMessage = {
            role: 'assistant',
            content: proactiveMessage
          };
          setMessages([newAssistantMessage]);
        } catch (error) {
          console.error('Error generating proactive message:', error);
        } finally {
          setIsLoading(false);
        }
      }
    };

    showProactiveMessage();
  }, [hasShownProactiveMessage, messages.length]);

  return (
    <div className="flex flex-col h-full bg-[#0A0A0B] text-white w-full flex-grow overflow-hidden">
      {/* Messages Area */}
      <div className="flex-grow p-6 overflow-y-auto space-y-6 no-scrollbar">
        {messages.length === 0 ? (
          <div className="text-center flex flex-col items-center justify-center h-full">
            <div className="mb-6">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
            </div>
            <p className="text-xl font-medium text-white/90 mb-8">Como posso ajudar?</p>
          </div>
        ) : (
          <div className="w-full max-w-3xl mx-auto space-y-6">
            {messages.map((message, index) => (
              <div key={index} className="space-y-3">
                {message.role === 'user' ? (
                  <div className="flex justify-end">
                    <div className="bg-[#1A1A1B] rounded-2xl px-4 py-3 max-w-[80%]">
                      <p className="text-white/90">{message.content}</p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-semibold bg-gradient-to-r from-green-500 to-teal-500 text-white px-3 py-1 rounded-full uppercase tracking-wider">AGENTE PROATIVO</span>
                    </div>
                    <div className="group relative">
                      <div className="prose prose-invert max-w-none">
                        <ReactMarkdown
                          remarkPlugins={[remarkGfm]}
                          components={{
                            p: ({node, ...props}) => <p className="mb-4 text-white/80" {...props} />,
                            ul: ({node, ...props}) => <ul className="mb-4 ml-6 list-disc text-white/80" {...props} />,
                            ol: ({node, ...props}) => <ol className="mb-4 ml-6 list-decimal text-white/80" {...props} />,
                            li: ({node, ...props}) => <li className="mb-1 text-white/80" {...props} />,
                            code: ({node, inline, ...props}: any) =>
                              inline ? (
                                <code className="bg-white/10 px-1.5 py-0.5 rounded text-sm text-purple-300" {...props} />
                              ) : (
                                <code className="block bg-[#1A1A1B] p-4 rounded-lg text-sm overflow-x-auto" {...props} />
                              ),
                            pre: ({node, ...props}) => <pre className="mb-4 overflow-x-auto" {...props} />,
                            h1: ({node, ...props}) => <h1 className="text-2xl font-bold mb-4 text-white" {...props} />,
                            h2: ({node, ...props}) => <h2 className="text-xl font-bold mb-3 text-white" {...props} />,
                            h3: ({node, ...props}) => <h3 className="text-lg font-bold mb-2 text-white" {...props} />,
                            a: ({node, ...props}) => <a className="text-purple-400 hover:text-purple-300 underline" {...props} />,
                          }}
                        >
                          {message.content}
                        </ReactMarkdown>
                      </div>
                    </div>
                    {/* Reaction buttons below AI message */}
                    <div className="flex items-center space-x-2 mt-2">
                      <button
                        onClick={() => copyToClipboard(message.content)}
                        className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
                        title="Copiar"
                      >
                        <svg className="w-4 h-4 text-white/60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <rect x="9" y="9" width="13" height="13" rx="2" strokeWidth="2"/>
                          <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" strokeWidth="2"/>
                        </svg>
                      </button>
                      <button
                        onClick={() => handleFeedback(`msg-${index}`, 'up', message.content)}
                        className={`p-2 rounded-lg transition-colors ${
                          feedbackGiven[`msg-${index}`] === 'up'
                            ? 'bg-green-500/20 hover:bg-green-500/30'
                            : 'bg-white/5 hover:bg-white/10'
                        }`}
                        title="Curtir"
                      >
                        <svg className={`w-4 h-4 ${feedbackGiven[`msg-${index}`] === 'up' ? 'text-green-400' : 'text-white/60'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" />
                        </svg>
                      </button>
                      <button
                        onClick={() => handleFeedback(`msg-${index}`, 'down', message.content)}
                        className={`p-2 rounded-lg transition-colors ${
                          feedbackGiven[`msg-${index}`] === 'down'
                            ? 'bg-red-500/20 hover:bg-red-500/30'
                            : 'bg-white/5 hover:bg-white/10'
                        }`}
                        title="Não curtir"
                      >
                        <svg className={`w-4 h-4 ${feedbackGiven[`msg-${index}`] === 'down' ? 'text-red-400' : 'text-white/60'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14H5.236a2 2 0 01-1.789-2.894l3.5-7A2 2 0 018.736 3h4.018a2 2 0 01.485.06l3.76.94m-7 10v5a2 2 0 002 2h.096c.5 0 .905-.405.905-.904 0-.715.211-1.413.608-2.008L17 13V4m-7 10h2m5-10h2a2 2 0 012 2v6a2 2 0 01-2 2h-2.5" />
                        </svg>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="p-6 border-t border-white/5">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center space-x-3 bg-[#1A1A1B] rounded-full px-4 py-3 border border-white/10">
            {/* Plus Button */}
            <button
              onClick={() => fileInputRef.current?.click()}
              className="p-2 hover:bg-white/5 rounded-full transition-colors"
              title="Anexar arquivo"
            >
              <svg className="w-5 h-5 text-white/60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
              </svg>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              onChange={handleFileUpload}
              multiple
            />

            {/* Input */}
            <input
              type="text"
              className="flex-grow bg-transparent text-white placeholder-white/40 focus:outline-none"
              placeholder="Pergunte ao Escreve.AI"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              disabled={isLoading}
            />

            {/* Model Selector */}
            <div className="relative">
              <button
                className="flex items-center space-x-2 px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 transition-colors"
                onClick={() => setShowModelDropdown((v) => !v)}
              >
                <span className="text-sm text-white/80">{selectedModel}</span>
                <svg className={`w-4 h-4 text-white/60 transition-transform ${showModelDropdown ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path>
                </svg>
              </button>
              {showModelDropdown && (
                <div className="absolute bottom-12 right-0 w-56 rounded-xl bg-[#1A1A1B] border border-white/10 shadow-2xl z-50 overflow-hidden">
                  {MODELS.map((model) => (
                    <div
                      key={model.name}
                      className={`flex items-center px-4 py-3 text-sm cursor-pointer transition-all ${
                        model.locked ? 'text-gray-600 cursor-not-allowed' : 'hover:bg-white/5 text-white/80 hover:text-white'
                      } ${selectedModel === model.name ? 'bg-white/10' : ''}`}
                      onClick={() => {
                        if (!model.locked) {
                          setSelectedModel(model.name);
                          setShowModelDropdown(false);
                        }
                      }}
                    >
                      <span className="flex-1">{model.displayName}</span>
                      {model.locked && (
                        <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 17a2 2 0 002-2v-2a2 2 0 00-2-2 2 2 0 00-2 2v2a2 2 0 002 2zm6-2V9a6 6 0 10-12 0v6a2 2 0 002 2h8a2 2 0 002-2z"/>
                        </svg>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Microphone Button */}
            <button
              onClick={handleVoiceInput}
              className={`p-2 rounded-full transition-colors ${
                isListening
                  ? 'bg-red-500/20 hover:bg-red-500/30'
                  : 'hover:bg-white/5'
              }`}
              title={isListening ? 'Ouvindo...' : 'Entrada de voz'}
            >
              <svg className={`w-5 h-5 ${isListening ? 'text-red-400 animate-pulse' : 'text-white/60'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"></path>
              </svg>
            </button>

            {/* Send Button */}
            <button
              onClick={handleSendMessage}
              disabled={isLoading || !inputMessage.trim()}
              className="p-2 rounded-full bg-purple-600 hover:bg-purple-700 disabled:bg-white/10 disabled:cursor-not-allowed transition-colors"
            >
              {isLoading ? (
                <div className="w-5 h-5 rounded-full animate-spin border-2 border-white/20 border-t-white" />
              ) : (
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 10l7-7m0 0l7 7m-7-7v18" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatScreen;
