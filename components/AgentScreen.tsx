import React, { useState, useRef, useEffect } from 'react';
import { useSession } from '../contexts/SessionContext';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth } from '../utils/firebase';
import { getTasks, getProjects, getNotes, getIdeas } from '../utils/storage';
import { ChatMessage, sendAgentMessage } from '../utils/ai';
import { getAgenticMode } from '../utils/agentic';

// Available models for selection
const MODELS = [
  { id: 'deepseek/deepseek-r1-0528', name: 'DeepSeek R1' },
  { id: 'haiku', name: 'Claude Haiku' },
  { id: 'sonnet', name: 'Claude Sonnet' },
  { id: 'opus', name: 'Claude Opus' },
];

// JSON syntax highlighter component
const JsonHighlight: React.FC<{ content: string }> = ({ content }) => {
  // Try to parse and format JSON
  const formatJson = (text: string) => {
    try {
      // Check if the content looks like JSON
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        return JSON.stringify(parsed, null, 2);
      }
    } catch {
      // Not valid JSON, return as-is
    }
    return text;
  };

  const highlightJson = (json: string) => {
    // Color coding for JSON elements
    return json
      .replace(/"([^"]+)":/g, '<span class="text-purple-400">"$1"</span>:')
      .replace(/: "([^"]+)"/g, ': <span class="text-green-400">"$1"</span>')
      .replace(/: (true|false)/g, ': <span class="text-blue-400">$1</span>')
      .replace(/: (\d+)/g, ': <span class="text-yellow-400">$1</span>')
      .replace(/: (null)/g, ': <span class="text-gray-500">$1</span>');
  };

  const formattedContent = formatJson(content);
  const isJson = formattedContent !== content;

  if (isJson) {
    return (
      <pre
        className="text-sm font-mono whitespace-pre-wrap overflow-x-auto"
        dangerouslySetInnerHTML={{ __html: highlightJson(formattedContent) }}
      />
    );
  }

  return <p className="text-white whitespace-pre-wrap">{content}</p>;
};

const AgentScreen: React.FC = () => {
  const { sessionId } = useSession();
  const [user] = useAuthState(auth);
  const [userData, setUserData] = useState<{ tasks: any[]; projects: any[]; notes: any[]; ideas: any[] }>({ tasks: [], projects: [], notes: [], ideas: [] });
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedModel, setSelectedModel] = useState(MODELS[0].id);
  const [showModelDropdown, setShowModelDropdown] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Reset agent data when user or session changes
  useEffect(() => {
    setMessages([]);
    setInputMessage('');
    // Fetch user-specific data
    const fetchUserData = async () => {
      if (user?.uid) {
        const [tasks, projects, notes, ideas] = await Promise.all([
          getTasks(),
          getProjects(),
          getNotes(),
          getIdeas()
        ]);
        setUserData({
          tasks: tasks.filter((t: any) => t.userId === user.uid),
          projects: projects.filter((p: any) => p.userId === user.uid),
          notes: notes.filter((n: any) => n.userId === user.uid),
          ideas: ideas.filter((i: any) => i.userId === user.uid)
        });
      } else {
        setUserData({ tasks: [], projects: [], notes: [], ideas: [] });
      }
    };
    fetchUserData();
  }, [user?.uid, sessionId]);

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      role: 'user',
      content: inputMessage.trim(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsLoading(true);

    try {
      const response = await sendAgentMessage(
        userMessage.content,
        JSON.stringify(userData),
        'agent',
        selectedModel
      );
      const assistantMessage: ChatMessage = {
        role: 'assistant',
        content: response,
      };
      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Error sending message:', error);
      const errorMessage: ChatMessage = {
        role: 'assistant',
        content: 'Desculpe, ocorreu um erro ao processar sua mensagem. Tente novamente.',
      };
      setMessages(prev => [...prev, errorMessage]);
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

  const getModelName = () => {
    return MODELS.find(m => m.id === selectedModel)?.name || 'DeepSeek R1';
  };

  const agenticMode = getAgenticMode(inputMessage);

  const handleNewChat = () => {
    setMessages([]);
    setInputMessage('');
    inputRef.current?.focus();
  };

  return (
    <div className="flex flex-col h-full bg-[#0D0D0F]">
      {/* Header - Vectal style */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
        <button className="p-2 text-gray-400 hover:text-white transition-colors">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="4" y1="6" x2="20" y2="6"></line>
            <line x1="4" y1="12" x2="20" y2="12"></line>
            <line x1="4" y1="18" x2="20" y2="18"></line>
          </svg>
        </button>

        <h1 className="text-white font-medium text-lg">Chat</h1>

        <div className="flex items-center gap-2">
          <button className="p-2 text-gray-400 hover:text-white transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
            </svg>
          </button>
          <button
            onClick={handleNewChat}
            className="p-2 text-gray-400 hover:text-white transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14"></path>
              <path d="M12 5v14"></path>
            </svg>
          </button>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center mb-4">
              <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
              </svg>
            </div>
            <h2 className="text-xl font-semibold text-white mb-2">Olá! Como posso ajudar?</h2>
            <p className="text-gray-400 max-w-md">
              Pergunte qualquer coisa sobre suas tarefas, projetos ou peça para criar algo novo.
            </p>
          </div>
        )}

        {messages.map((message, index) => (
          <div
            key={index}
            className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-3 ${message.role === 'user'
                  ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white'
                  : 'bg-[#1A1A1D] text-white border border-white/10'
                }`}
            >
              <JsonHighlight content={message.content} />
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-[#1A1A1D] rounded-2xl px-4 py-3 border border-white/10">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Area - Vectal style */}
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
              placeholder="Pergunte ao Vectal..."
              className="flex-1 bg-transparent text-white placeholder-gray-500 focus:outline-none"
              disabled={isLoading}
            />

            {/* Agentic Mode Indicator */}
            {agenticMode === 'agentic' && (
              <span className="mx-2 px-2 py-0.5 bg-green-500/20 text-green-400 text-xs rounded border border-green-500/30 animate-pulse">
                Agentic Mode
              </span>
            )}

            {/* Microphone button */}
            <button className="p-2 text-gray-400 hover:text-white transition-colors mx-1">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"></path>
                <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
                <line x1="12" y1="19" x2="12" y2="22"></line>
              </svg>
            </button>

            {/* Send button */}
            <button
              onClick={handleSendMessage}
              disabled={isLoading || !inputMessage.trim()}
              className={`p-2 rounded-full transition-all ${inputMessage.trim() && !isLoading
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
          <div className="flex items-center px-4 py-2 border-t border-white/5">
            <button className="p-1 text-gray-400 hover:text-white transition-colors mr-2">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14"></path>
                <path d="M12 5v14"></path>
              </svg>
            </button>

            {/* Model dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowModelDropdown(!showModelDropdown)}
                className="flex items-center gap-2 px-3 py-1.5 text-sm text-gray-300 hover:text-white transition-colors rounded-lg hover:bg-white/5"
              >
                <span>{getModelName()}</span>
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
                      className={`w-full text-left px-4 py-2 text-sm transition-colors ${selectedModel === model.id
                          ? 'bg-purple-600/20 text-purple-400'
                          : 'text-gray-300 hover:bg-white/5'
                        }`}
                    >
                      {model.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AgentScreen;
