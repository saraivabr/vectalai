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
import ModelSelector from './ModelSelector';
import { triggerChatMessageWorkflow, triggerTaskCreatedWorkflow, triggerTaskCompletedWorkflow } from '../utils/workflowEngine';

interface ChatScreenProps { }

const ChatScreen: React.FC<ChatScreenProps> = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [currentMode, setCurrentMode] = useState<'chat' | 'agent' | 'deep-research'>('chat');
  const [showModelSelector, setShowModelSelector] = useState(false);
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
  const [attachedFiles, setAttachedFiles] = useState<Array<{ name: string; content: string; size: number }>>([]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleAgentCommand = async (command: string): Promise<string> => {
    const lowerCommand = command.toLowerCase();
    let agentResponse = '';

    // Helper: Generate clarification for ambiguous updates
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

      return `Encontrei ${matchingItems.length} itens correspondentes:\n${itemList}`;
    };

    // Helper: Check for spelling mistakes
    const checkForSpellingMistakes = async (itemType: string, searchTerm: string) => {
      let items: any[] = [];
      if (itemType === 'task') items = await getTasks();
      else if (itemType === 'project') items = await getProjects();
      else if (itemType === 'note') items = await getNotes();
      else if (itemType === 'idea') items = await getIdeas();

      const spellingSuggestions: string[] = [];

      items.forEach((item: any) => {
        const content = itemType === 'task' ? item.title :
          itemType === 'project' ? item.name :
            item.content;

        const contentLower = content.toLowerCase();
        const searchLower = searchTerm.toLowerCase();

        if (contentLower.includes(searchLower) || searchLower.includes(contentLower)) {
          if (contentLower !== searchLower) {
            spellingSuggestions.push(`Você quis dizer "${content}"?`);
          }
        }
      });

      if (spellingSuggestions.length > 0) {
        return `\n\nSugestões de correção:\n${spellingSuggestions.slice(0, 3).join('\n')}`;
      }
      return '';
    };

    if (lowerCommand.startsWith('create task')) {
      const taskContent = command.substring('create task'.length).trim();
      if (taskContent) {
        const newTask: Task = { id: Date.now().toString(), title: taskContent, completed: false, createdAt: new Date().toISOString() };
        const user = auth.currentUser;
        const taskRef = await addTask(newTask, user?.uid);
        agentResponse = `Tarefa "${taskContent}" criada com sucesso.`;

        // Trigger workflow para task_created
        if (user?.uid) {
          triggerTaskCreatedWorkflow(user.uid, { ...newTask, id: taskRef.id }).catch(err =>
            console.error('Erro ao executar workflow task_created:', err)
          );
        }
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
    } else if (lowerCommand.startsWith('update task')) {
      const updateContent = command.substring('update task'.length).trim();
      const parts = updateContent.split(' to ');

      if (parts.length === 2) {
        const searchString = parts[0].trim();
        const newContent = parts[1].trim();
        const tasks = await getTasks();
        const taskIndex = tasks.findIndex((t: any) => t.title.toLowerCase().includes(searchString.toLowerCase()));
        if (taskIndex !== -1) {
          const oldTitle = (tasks[taskIndex] as Task).title;
          await updateTask(tasks[taskIndex].id, { title: newContent });
          agentResponse = `Tarefa "${oldTitle}" atualizada para "${newContent}".`;
        } else {
          agentResponse = `Tarefa contendo "${searchString}" não encontrada.`;
        }
      } else {
        const searchTerm = updateContent.trim();
        if (searchTerm) {
          agentResponse = await generateClarificationMessage('task', searchTerm);
          agentResponse += await checkForSpellingMistakes('task', searchTerm);
        } else {
          agentResponse = 'Por favor especifique: "update task [nome] to [novo nome]"';
        }
      }
    } else if (lowerCommand.startsWith('toggle task complete')) {
      const searchString = command.substring('toggle task complete'.length).trim();
      const tasks = await getTasks();
      const taskIndex = tasks.findIndex((t: any) => t.title.toLowerCase().includes(searchString.toLowerCase()));
      if (taskIndex !== -1) {
        const task = tasks[taskIndex] as Task;
        const taskTitle = task.title;
        const newCompletedStatus = !task.completed;
        const user = auth.currentUser;

        await updateTask(task.id, { completed: newCompletedStatus }, user?.uid);
        agentResponse = `Tarefa "${taskTitle}" marcada como ${newCompletedStatus ? 'concluída' : 'pendente'}.`;

        // Trigger workflow para task_completed se foi marcada como completa
        if (newCompletedStatus && user?.uid) {
          triggerTaskCompletedWorkflow(user.uid, { ...task, completed: true }).catch(err =>
            console.error('Erro ao executar workflow task_completed:', err)
          );
        }
      } else {
        agentResponse = `Tarefa contendo "${searchString}" não encontrada.`;
      }
    } else if (lowerCommand.startsWith('delete task')) {
      const searchString = command.substring('delete task'.length).trim();
      const tasks = await getTasks();
      const taskIndexToDelete = tasks.findIndex((t: any) => t.title.toLowerCase().includes(searchString.toLowerCase()));
      if (taskIndexToDelete !== -1) {
        const deletedTaskTitle = (tasks[taskIndexToDelete] as Task).title;
        await deleteTask(tasks[taskIndexToDelete].id);
        agentResponse = `Tarefa "${deletedTaskTitle}" excluída com sucesso.`;
      } else {
        agentResponse = `Tarefa contendo "${searchString}" não encontrada.`;
      }
    } else if (lowerCommand.startsWith('create project')) {
      const projectName = command.substring('create project'.length).trim();
      if (projectName) {
        const newProject: Project = { id: Date.now().toString(), name: projectName, description: '', createdAt: new Date().toISOString() };
        await addProject(newProject);
        agentResponse = `Projeto "${projectName}" criado com sucesso.`;
      } else {
        agentResponse = 'Por favor, forneça um nome para o projeto.';
      }
    } else if (lowerCommand.startsWith('list projects')) {
      const projects = await getProjects();
      if (projects.length > 0) {
        agentResponse = 'Seus projetos:\n' + projects.map((p: any) => `- ${p.name}`).join('\n');
      } else {
        agentResponse = 'Você não tem projetos.';
      }
    } else if (lowerCommand.startsWith('create note')) {
      const noteContent = command.substring('create note'.length).trim();
      if (noteContent) {
        const newNote: Note = { id: Date.now().toString(), content: noteContent, createdAt: new Date().toISOString() };
        await addNote(newNote);
        agentResponse = `Nota criada: "${noteContent}"`;
      } else {
        agentResponse = 'Por favor, forneça o conteúdo da nota.';
      }
    } else if (lowerCommand.startsWith('list notes')) {
      const notes = await getNotes();
      if (notes.length > 0) {
        agentResponse = 'Suas notas:\n' + notes.map((n: any) => `- ${n.content}`).join('\n');
      } else {
        agentResponse = 'Você não tem notas.';
      }
    } else if (lowerCommand.startsWith('create idea')) {
      const ideaContent = command.substring('create idea'.length).trim();
      if (ideaContent) {
        const newIdea: Idea = { id: Date.now().toString(), content: ideaContent, createdAt: new Date().toISOString() };
        await addIdea(newIdea);
        agentResponse = `Ideia criada: "${ideaContent}"`;
      } else {
        agentResponse = 'Por favor, forneça o conteúdo da ideia.';
      }
    } else if (lowerCommand.startsWith('list ideas')) {
      const ideas = await getIdeas();
      if (ideas.length > 0) {
        agentResponse = 'Suas ideias:\n' + ideas.map((i: any) => `- ${i.content}`).join('\n');
      } else {
        agentResponse = 'Você não tem ideias.';
      }
    } else {
      agentResponse = 'Comandos disponíveis:\n\nTasks:\n- create task [nome]\n- list tasks\n- update task [nome] to [novo]\n- toggle task complete [nome]\n- delete task [nome]\n\nProjects:\n- create project [nome]\n- list projects\n- delete project [nome]\n\nNotes & Ideas:\n- create note/idea [conteúdo]\n- list notes/ideas\n- delete note/idea [conteúdo]';
    }

    triggerRefresh();
    return agentResponse;
  };

  const handleSendMessage = async () => {
    if (inputMessage.trim() === '' && attachedFiles.length === 0) return;

    // Build message content with file attachments
    let messageContent = inputMessage;
    if (attachedFiles.length > 0) {
      messageContent += '\n\n---ARQUIVOS ANEXADOS---\n';
      attachedFiles.forEach(file => {
        messageContent += `\n[Arquivo: ${file.name}]\n${file.content}\n`;
      });
    }

    const newUserMessage: ChatMessage = { role: 'user', content: inputMessage };
    setMessages((prevMessages) => [...prevMessages, newUserMessage]);
    setInputMessage('');
    setAttachedFiles([]);
    setIsLoading(true);

    let assistantResponseContent: string;

    if (currentMode === 'agent') {
      assistantResponseContent = await handleAgentCommand(messageContent);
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
        const response = await sendChatMessage(messageContent, "chat", userData, modelId);
        assistantResponseContent = response;
      } catch (error) {
        console.error('Error sending message:', error);
        assistantResponseContent = 'Desculpe, não consegui obter uma resposta da IA.';
      }
    }

    const newAssistantMessage: ChatMessage = { role: 'assistant', content: assistantResponseContent };
    setMessages((prevMessages) => [...prevMessages, newAssistantMessage]);
    setIsLoading(false);

    // Trigger workflows para chat_message_sent
    const user = auth.currentUser;
    if (user?.uid) {
      triggerChatMessageWorkflow(user.uid, messageContent).catch(err =>
        console.error('Erro ao executar workflow:', err)
      );
    }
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

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const MAX_FILE_SIZE = 100 * 1024; // 100KB
    const ALLOWED_EXTENSIONS = ['.txt', '.md', '.json', '.csv'];
    const newFiles: Array<{ name: string; content: string; size: number }> = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];

      // Check file extension
      const extension = '.' + file.name.split('.').pop()?.toLowerCase();
      if (!ALLOWED_EXTENSIONS.includes(extension)) {
        alert(`Arquivo ${file.name} não suportado. Use: ${ALLOWED_EXTENSIONS.join(', ')}`);
        continue;
      }

      // Check file size
      if (file.size > MAX_FILE_SIZE) {
        alert(`Arquivo ${file.name} muito grande. Limite: 100KB`);
        continue;
      }

      try {
        const content = await file.text();
        newFiles.push({
          name: file.name,
          content: content,
          size: file.size
        });
      } catch (error) {
        console.error('Error reading file:', error);
        alert(`Erro ao ler arquivo ${file.name}`);
      }
    }

    if (newFiles.length > 0) {
      setAttachedFiles(prev => [...prev, ...newFiles]);
    }

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const removeAttachedFile = (index: number) => {
    setAttachedFiles(prev => prev.filter((_, i) => i !== index));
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
    <div className="flex flex-col h-full bg-[#1A1A1A] text-white w-full flex-grow overflow-hidden relative">
      {/* Deep Research Indicator */}
      {currentMode === 'deep-research' && (
        <div className="absolute top-0 left-0 right-0 z-10 bg-blue-900/50 border-b border-blue-500/50 p-2 text-center text-xs text-blue-200 backdrop-blur-sm">
          <span className="font-bold">Ultra Search:</span> Deep Research Mode Ativado
        </div>
      )}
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
                    <div className="bg-[#333333] rounded-lg px-4 py-2 max-w-[80%]">
                      <p className="text-white">{message.content}</p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="group relative">
                      <div className="bg-[#444444] rounded-lg px-4 py-2 text-white">
                        <ReactMarkdown
                          remarkPlugins={[remarkGfm]}
                          components={{
                            p: ({ node, ...props }) => <p className="mb-4 text-white/80" {...props} />,
                            ul: ({ node, ...props }) => <ul className="mb-4 ml-6 list-disc text-white/80" {...props} />,
                            ol: ({ node, ...props }) => <ol className="mb-4 ml-6 list-decimal text-white/80" {...props} />,
                            li: ({ node, ...props }) => <li className="mb-1 text-white/80" {...props} />,
                            code: ({ node, inline, ...props }: any) =>
                              inline ? (
                                <code className="bg-white/10 px-1.5 py-0.5 rounded text-sm text-purple-300" {...props} />
                              ) : (
                                <code className="block bg-[#1A1A1B] p-4 rounded-lg text-sm overflow-x-auto" {...props} />
                              ),
                            pre: ({ node, ...props }) => <pre className="mb-4 overflow-x-auto" {...props} />,
                            h1: ({ node, ...props }) => <h1 className="text-2xl font-bold mb-4 text-white" {...props} />,
                            h2: ({ node, ...props }) => <h2 className="text-xl font-bold mb-3 text-white" {...props} />,
                            h3: ({ node, ...props }) => <h3 className="text-lg font-bold mb-2 text-white" {...props} />,
                            a: ({ node, ...props }) => <a className="text-purple-400 hover:text-purple-300 underline" {...props} />,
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
                          <rect x="9" y="9" width="13" height="13" rx="2" strokeWidth="2" />
                          <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" strokeWidth="2" />
                        </svg>
                      </button>
                      <button
                        onClick={() => handleFeedback(`msg-${index}`, 'up', message.content)}
                        className={`p-2 rounded-lg transition-colors ${feedbackGiven[`msg-${index}`] === 'up'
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
                        className={`p-2 rounded-lg transition-colors ${feedbackGiven[`msg-${index}`] === 'down'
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
      <div className="p-4 bg-[#1A1A1A] border-t border-[#333333]">
        <div className="w-full">
          {/* Attached Files Display */}
          {attachedFiles.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-2">
              {attachedFiles.map((file, index) => (
                <div
                  key={index}
                  className="flex items-center space-x-2 bg-purple-600/20 border border-purple-500/30 rounded-lg px-3 py-1.5"
                >
                  <svg className="w-4 h-4 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <span className="text-sm text-purple-300">{file.name}</span>
                  <span className="text-xs text-purple-400/70">({Math.round(file.size / 1024)}KB)</span>
                  <button
                    onClick={() => removeAttachedFile(index)}
                    className="ml-1 text-purple-400 hover:text-purple-300"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center space-x-2">
            {/* Plus Button */}
            <button
              onClick={() => fileInputRef.current?.click()}
              className="p-2 hover:bg-white/5 rounded-full transition-colors"
              title="Anexar arquivo"
            >
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
              </svg>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              onChange={handleFileUpload}
              multiple
              accept=".txt,.md,.json,.csv"
            />

            {/* Input */}
            <input
              type="text"
              className="flex-grow bg-[#2C2C2C] p-3 rounded-full text-white placeholder-[#888888] focus:outline-none"
              placeholder="Message Vectal..."
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              disabled={isLoading}
            />

            {/* Model Selector Button */}
            <button
              onClick={() => setShowModelSelector(true)}
              className="flex items-center space-x-2 px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 transition-colors group"
              title="Selecionar modelo de IA"
            >
              <svg className="w-4 h-4 text-white/60 group-hover:text-white/80" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
              <span className="text-sm text-white/80 group-hover:text-white">{selectedModel}</span>
            </button>

            {/* Deep Research Toggle */}
            <button
              onClick={() => setCurrentMode(prev => prev === 'deep-research' ? 'chat' : 'deep-research')}
              className={`p-2 rounded-full transition-colors ${currentMode === 'deep-research'
                ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-500/50'
                : 'hover:bg-white/5 text-white/60'
                }`}
              title="Ativar Ultra Search (Deep Research)"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </button>

            {/* Microphone Button */}
            <button
              onClick={handleVoiceInput}
              className={`p-2 rounded-full transition-colors ${isListening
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

      {/* Model Selector Modal */}
      <ModelSelector
        isOpen={showModelSelector}
        onClose={() => setShowModelSelector(false)}
        selectedModel={selectedModel}
        onSelectModel={setSelectedModel}
      />
    </div>
  );
};

export default ChatScreen;
