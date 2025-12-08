import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage, sendChatMessage } from '../utils/ai';
import {
  Task, Project, Note, Idea,
  getTasks, addTask, updateTask, deleteTask,
  getProjects, addProject, updateProject, deleteProject,
  getNotes, addNote, updateNote, deleteNote,
  getIdeas, addIdea, updateIdea, deleteIdea
} from '../utils/storage';
import Button from './UI/Button';
import { copyToClipboard } from '../utils/clipboard';
import { useRefresh } from '../contexts/RefreshContext';
import Image from 'next/image';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface ChatScreenProps {}

const ChatScreen: React.FC<ChatScreenProps> = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [currentMode, setCurrentMode] = useState<'chat' | 'agent' | 'deep-research'>('chat');
  const [showModelDropdown, setShowModelDropdown] = useState(false);
  const [selectedModel, setSelectedModel] = useState('GPT 4.1');
  const models = [
    { name: 'GPT 4.1', displayName: 'GPT 4.1', id: 'openai/gpt-4o', locked: false },
    { name: 'DeepSeek R1', displayName: 'DeepSeek R1', id: 'deepseek/deepseek-r1-0528', locked: false },
    { name: 'Claude 3.5 Sonnet', displayName: 'Claude 3.5 Sonnet', id: 'anthropic/claude-3.5-sonnet', locked: false },
    { name: 'GPT-4o Mini', displayName: 'GPT-4o Mini', id: 'openai/gpt-4o-mini', locked: false },
    { name: 'Gemini 2.0 Flash', displayName: 'Gemini 2.0 Flash', id: 'google/gemini-2.0-flash-exp:free', locked: false },
    { name: 'Llama 3.3 70B', displayName: 'Llama 3.3 70B', id: 'meta-llama/llama-3.3-70b-instruct', locked: false },
    { name: 'Mistral Large', displayName: 'Mistral Large', id: 'mistralai/mistral-large-2411', locked: false },
    { name: 'Qwen 2.5 72B', displayName: 'Qwen 2.5 72B', id: 'qwen/qwen-2.5-72b-instruct', locked: false },
  ];
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { triggerRefresh } = useRefresh();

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
        const [tasks, projects, notes, ideas] = await Promise.all([
          getTasks(),
          getProjects(),
          getNotes(),
          getIdeas()
        ]);
        const userData = { tasks, projects, notes, ideas };
        const currentModel = models.find(m => m.name === selectedModel);
        const modelId = currentModel?.id || 'deepseek/deepseek-r1-0528';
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

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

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
                      <span className="text-xs font-semibold text-purple-400 uppercase tracking-wider">PROACTIVE AGENT</span>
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
                      <div className="absolute top-0 right-0 opacity-0 group-hover:opacity-100 transition-opacity flex items-center space-x-2">
                        <button
                          onClick={() => copyToClipboard(message.content)}
                          className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
                          title="Copy"
                        >
                          <svg className="w-4 h-4 text-white/60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <rect x="9" y="9" width="13" height="13" rx="2" strokeWidth="2"/>
                            <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" strokeWidth="2"/>
                          </svg>
                        </button>
                        <button className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors" title="Thumbs up">
                          <svg className="w-4 h-4 text-white/60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" />
                          </svg>
                        </button>
                        <button className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors" title="Thumbs down">
                          <svg className="w-4 h-4 text-white/60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14H5.236a2 2 0 01-1.789-2.894l3.5-7A2 2 0 018.736 3h4.018a2 2 0 01.485.06l3.76.94m-7 10v5a2 2 0 002 2h.096c.5 0 .905-.405.905-.904 0-.715.211-1.413.608-2.008L17 13V4m-7 10h2m5-10h2a2 2 0 012 2v6a2 2 0 01-2 2h-2.5" />
                          </svg>
                        </button>
                      </div>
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
            <button className="p-2 hover:bg-white/5 rounded-full transition-colors">
              <svg className="w-5 h-5 text-white/60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
              </svg>
            </button>

            {/* Input */}
            <input
              type="text"
              className="flex-grow bg-transparent text-white placeholder-white/40 focus:outline-none"
              placeholder="Ask Vectal anything"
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
                  {models.map((model) => (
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
            <button className="p-2 hover:bg-white/5 rounded-full transition-colors">
              <svg className="w-5 h-5 text-white/60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
