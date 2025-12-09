import React, { useState, useEffect } from 'react';
import { useDrag, useDrop, DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { Task, getTasks, Project, getProjects, addTask, updateTask, deleteTask, handleTaskCompletion } from '../utils/storage';
import Card from './UI/Card';
import Button from './UI/Button';
import { useRefresh } from '../contexts/RefreshContext';
import { Trash2, ChevronRight, CheckCircle, Circle, Edit, MoreVertical, User, Bell, Plus, X, Calendar, Flag, Sparkles, LayoutList, LayoutGrid, ListOrdered, ChevronDown, Filter } from 'lucide-react';

interface TaskCreationCardProps {
  onClose: () => void;
  onTaskCreated: () => void;
}

const TaskCreationCard: React.FC<TaskCreationCardProps> = ({ onClose, onTaskCreated }) => {
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [importance, setImportance] = useState<Task['importance']>(undefined);
  const [description, setDescription] = useState('');
  const [projects, setProjectsState] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string | undefined>(undefined);

  useEffect(() => {
    async function fetchProjects() {
      const projects = await getProjects();
      setProjectsState(projects as Project[]);
    }
    fetchProjects();
  }, []);

  const handleCreate = async () => {
    if (!title.trim()) return;
    const newTask: Omit<Task, 'id'> = {
      title: title.trim(),
      completed: false,
      createdAt: new Date().toISOString(),
      ...(dueDate && { dueDate }),
      ...(importance && { importance }),
      ...(description && { description }),
      ...(selectedProjectId && { projectId: selectedProjectId }),
    };
    await addTask(newTask as Task);
    onTaskCreated();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-md p-6 rounded-xl bg-neutral-950 border border-white/10 shadow-2xl animate-scale-in">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-lg font-light text-white">Nova Tarefa</h2>
          <button onClick={onClose} className="p-1 text-neutral-600 hover:text-white transition-colors">
            <X size={18} strokeWidth={1.5} />
          </button>
        </div>

        <div className="space-y-3">
          <input
            type="text"
            placeholder="Título da tarefa"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            autoFocus
            className="w-full px-3 py-2.5 rounded-lg bg-white/5 border border-white/10 text-white text-[15px] placeholder-neutral-600 focus:border-white/20 focus:bg-white/[0.07] transition-all outline-none"
          />

          <div className="grid grid-cols-2 gap-3">
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="px-3 py-2.5 rounded-lg bg-white/5 border border-white/10 text-white text-sm focus:border-white/20 focus:bg-white/[0.07] transition-all outline-none"
            />
            <select
              value={importance || ''}
              onChange={(e) => setImportance(e.target.value as Task['importance'])}
              className="px-3 py-2.5 rounded-lg bg-white/5 border border-white/10 text-white text-sm focus:border-white/20 focus:bg-white/[0.07] transition-all outline-none"
            >
              <option value="">Prioridade</option>
              <option value="Min">Mínima</option>
              <option value="Low">Baixa</option>
              <option value="Med">Média</option>
              <option value="High">Alta</option>
              <option value="Max">Máxima</option>
            </select>
          </div>

          <textarea
            placeholder="Descrição (opcional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            className="w-full px-3 py-2.5 rounded-lg bg-white/5 border border-white/10 text-white text-sm placeholder-neutral-600 focus:border-white/20 focus:bg-white/[0.07] transition-all resize-none outline-none"
          />

          {projects.length > 0 && (
            <select
              value={selectedProjectId || ''}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg bg-white/5 border border-white/10 text-white text-sm focus:border-white/20 focus:bg-white/[0.07] transition-all outline-none"
            >
              <option value="">Projeto (opcional)</option>
              {projects.map(project => (
                <option key={project.id} value={project.id}>{project.name}</option>
              ))}
            </select>
          )}

          <button
            onClick={handleCreate}
            className="w-full py-2.5 px-4 rounded-lg bg-white text-black font-light hover:bg-white/90 transition-all"
          >
            Criar Tarefa
          </button>
        </div>
      </div>
    </div>
  );
};

interface TasksListProps {
  initialProjectFilter?: string;
}

const TasksList: React.FC<TasksListProps> = ({ initialProjectFilter }) => {
  const [tasks, setTasksState] = useState<Task[]>([]);
  const [projects, setProjectsState] = useState<Project[]>([]);
  const [showCreationCard, setShowCreationCard] = useState(false);
  const [view, setView] = useState<'list' | 'kanban'>('list');
  const [priorityFilter, setPriorityFilter] = useState<Task['importance'] | 'all'>('all');
  const [selectedProjectFilter, setSelectedProjectFilter] = useState<string | 'all'>(initialProjectFilter || 'all');
  const [showAIToolkit, setShowAIToolkit] = useState(false);
  const { refreshKey, triggerRefresh } = useRefresh();

  const aiToolkitActions = [
    { id: 'cleanup', label: 'Cleanup', icon: '↑↓', description: 'Organizar e limpar tarefas' },
    { id: 'refocus', label: 'Re-focus', icon: '◎', description: 'Focar nas tarefas importantes', highlighted: true },
    { id: 'deprioritize', label: 'De-Prioritize', icon: '↓', description: 'Reduzir prioridade de tarefas' },
  ];

  // Update project filter when prop changes
  useEffect(() => {
    if (initialProjectFilter) {
      setSelectedProjectFilter(initialProjectFilter);
    }
  }, [initialProjectFilter]);

  useEffect(() => {
    async function fetchData() {
      const tasks = await getTasks();
      const projects = await getProjects();
      setTasksState(tasks as Task[]);
      setProjectsState(projects as Project[]);
    }
    fetchData();
  }, [refreshKey]);

  const toggleTaskCompletion = async (id: string) => {
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    // Use handleTaskCompletion for recurring task automation
    await handleTaskCompletion(id, !task.completed);
    triggerRefresh();
  };

  const handleDeleteTask = async (id: string) => {
    await deleteTask(id);
    triggerRefresh();
  };

  const isTaskOverdue = (task: Task) => {
    if (!task.dueDate || task.completed) return false;
    return new Date(task.dueDate) < new Date();
  };

  const getProjectById = (projectId?: string) => {
    if (!projectId) return null;
    return projects.find(p => p.id === projectId);
  };

  const handleAIToolkitAction = async (actionId: string) => {
    try {
      switch (actionId) {
        case 'cleanup':
          await handleCleanup();
          break;
        case 'refocus':
          await handleRefocus();
          break;
        case 'deprioritize':
          await handleDeprioritize();
          break;
      }
    } catch (error) {
      console.error('Error executing AI Toolkit action:', error);
      alert('Erro ao executar ação. Por favor, tente novamente.');
    }
    setShowAIToolkit(false);
  };

  // Cleanup: Archive or delete completed tasks older than 7 days
  const handleCleanup = async () => {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    let deletedCount = 0;
    for (const task of tasks) {
      if (task.completed && new Date(task.createdAt) < sevenDaysAgo) {
        await deleteTask(task.id);
        deletedCount++;
      }
    }

    if (deletedCount > 0) {
      alert(`✨ Cleanup concluído! ${deletedCount} tarefa(s) antiga(s) removida(s).`);
      triggerRefresh();
    } else {
      alert('Nenhuma tarefa antiga para limpar.');
    }
  };

  // Re-focus: Clear all isFocusOfDay and set highest priority task
  const handleRefocus = async () => {
    const incompleteTasks = tasks.filter(t => !t.completed);

    if (incompleteTasks.length === 0) {
      alert('Não há tarefas pendentes para focar.');
      return;
    }

    // Clear all focus flags
    for (const task of tasks) {
      if (task.isFocusOfDay) {
        await updateTask(task.id, { isFocusOfDay: false });
      }
    }

    // Find highest priority task
    const priorityOrder = { 'Max': 1, 'High': 2, 'Med': 3, 'Low': 4, 'Min': 5 };
    incompleteTasks.sort((a, b) => {
      const aPriority = priorityOrder[a.importance || 'Med'] || 3;
      const bPriority = priorityOrder[b.importance || 'Med'] || 3;

      if (aPriority !== bPriority) return aPriority - bPriority;

      // If same priority, sort by due date (earlier first)
      if (a.dueDate && b.dueDate) {
        return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      }
      if (a.dueDate) return -1;
      if (b.dueDate) return 1;

      return 0;
    });

    const highestPriorityTask = incompleteTasks[0];
    await updateTask(highestPriorityTask.id, { isFocusOfDay: true });

    alert(`✨ Re-focus concluído! "${highestPriorityTask.title}" definida como foco do dia.`);
    triggerRefresh();
  };

  // De-prioritize: Reduce importance of all High/Max tasks to Med
  const handleDeprioritize = async () => {
    let updatedCount = 0;

    for (const task of tasks) {
      if (task.importance === 'High' || task.importance === 'Max') {
        await updateTask(task.id, { importance: 'Med' });
        updatedCount++;
      }
    }

    if (updatedCount > 0) {
      alert(`✨ De-prioritize concluído! ${updatedCount} tarefa(s) reduzida(s) para prioridade Média.`);
      triggerRefresh();
    } else {
      alert('Nenhuma tarefa de alta prioridade para reduzir.');
    }
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (showAIToolkit && !target.closest('.ai-toolkit-dropdown')) {
        setShowAIToolkit(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showAIToolkit]);

  // Filter tasks based on priority and project filters
  const filteredTasks = tasks.filter(task => {
    const priorityMatch = priorityFilter === 'all' || task.importance === priorityFilter;
    const projectMatch = selectedProjectFilter === 'all' || task.projectId === selectedProjectFilter;
    return priorityMatch && projectMatch;
  });

  const pendingTasks = filteredTasks.filter(t => !t.completed);
  const completedTasks = filteredTasks.filter(t => t.completed);

  return (
    <div className="flex flex-col h-full w-full max-w-4xl mx-auto px-8 py-8 animate-fade-in bg-[#09090B]">
      {/* Header - Ultra Clean */}
      <div className="flex items-center justify-between mb-10">
        <div className="flex items-center gap-4">
          <h1 className="text-3xl font-light text-white tracking-tight">
            Tarefas
          </h1>
          <span className="text-sm text-neutral-600 font-light">
            {completedTasks.length} de {filteredTasks.length}
          </span>
        </div>

        <button
          onClick={() => setShowCreationCard(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.1] text-white transition-all"
          title="Adicionar tarefa"
        >
          <Plus size={18} strokeWidth={1.5} />
          <span className="text-sm font-light">Nova</span>
        </button>
      </div>

      {/* Toolbar - Ultra Minimal */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-6">
          {/* View Toggle */}
          <div className="flex items-center gap-4">
            <button
              onClick={() => setView('list')}
              className={`transition-all ${
                view === 'list'
                  ? 'text-white'
                  : 'text-neutral-600 hover:text-neutral-400'
              }`}
              title="Lista"
            >
              <LayoutList size={20} strokeWidth={1.5} />
            </button>
            <button
              onClick={() => setView('kanban')}
              className={`transition-all ${
                view === 'kanban'
                  ? 'text-white'
                  : 'text-neutral-600 hover:text-neutral-400'
              }`}
              title="Kanban"
            >
              <LayoutGrid size={20} strokeWidth={1.5} />
            </button>
          </div>

          <div className="w-px h-4 bg-white/10"></div>

          {/* Priority Filter */}
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as Task['importance'] | 'all')}
            className="appearance-none bg-transparent text-sm text-neutral-500 hover:text-neutral-300 transition-all outline-none cursor-pointer font-light"
          >
            <option value="all">Todas</option>
            <option value="Max">Máxima</option>
            <option value="High">Alta</option>
            <option value="Med">Média</option>
            <option value="Low">Baixa</option>
            <option value="Min">Mínima</option>
          </select>

          {/* Project Filter */}
          {projects.length > 0 && (
            <select
              value={selectedProjectFilter}
              onChange={(e) => setSelectedProjectFilter(e.target.value)}
              className="appearance-none bg-transparent text-sm text-neutral-500 hover:text-neutral-300 transition-all outline-none cursor-pointer font-light"
            >
              <option value="all">Todos</option>
              {projects.map(project => (
                <option key={project.id} value={project.id}>{project.name}</option>
              ))}
            </select>
          )}

          {/* Clear Filters */}
          {(priorityFilter !== 'all' || selectedProjectFilter !== 'all') && (
            <button
              onClick={() => {
                setPriorityFilter('all');
                setSelectedProjectFilter('all');
              }}
              className="text-xs text-neutral-600 hover:text-neutral-400 transition-all font-light"
            >
              Limpar
            </button>
          )}
        </div>

        <div className="relative ai-toolkit-dropdown">
          <button
            onClick={() => setShowAIToolkit(!showAIToolkit)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-md text-sm text-purple-400/80 hover:text-purple-300 transition-all font-light"
          >
            <Sparkles size={16} strokeWidth={1.5} />
            <span>AI</span>
          </button>

          {showAIToolkit && (
            <div className="absolute right-0 top-full mt-2 w-56 rounded-lg bg-neutral-950 border border-white/10 shadow-2xl z-50 overflow-hidden animate-scale-in">
              {aiToolkitActions.map((action) => (
                <button
                  key={action.id}
                  onClick={() => handleAIToolkitAction(action.id)}
                  className="w-full px-4 py-3 flex items-center gap-3 hover:bg-white/5 transition-all text-left"
                >
                  <span className="text-base">{action.icon}</span>
                  <div className="flex-1">
                    <div className="text-sm text-white font-light">{action.label}</div>
                    <div className="text-xs text-neutral-600 font-light">{action.description}</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Task List - Ultra Clean */}
      {view === 'list' && (
        <div className="flex-1 overflow-y-auto space-y-0.5 scrollbar-thin scrollbar-thumb-white/5 scrollbar-track-transparent">
          {filteredTasks.length === 0 ? (
            <div className="text-center py-32">
              <p className="text-sm text-neutral-600 font-light">Nenhuma tarefa</p>
            </div>
          ) : (
            filteredTasks.map((task, index) => {
              const project = getProjectById(task.projectId);
              const overdue = isTaskOverdue(task);

              return (
                <div
                  key={task.id}
                  className={`group flex items-center gap-4 px-3 py-3 rounded-lg hover:bg-white/[0.02] transition-all duration-150 ${
                    task.completed ? 'opacity-40' : ''
                  }`}
                >
                  <button
                    onClick={() => toggleTaskCompletion(task.id)}
                    className={`
                      w-5 h-5 rounded-full flex items-center justify-center transition-all duration-200 flex-shrink-0
                      ${task.completed
                        ? 'bg-white text-black'
                        : 'border border-neutral-700/80 hover:border-neutral-500'
                      }
                    `}
                  >
                    {task.completed && (
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </button>

                  <div className="flex-1 min-w-0 flex items-center gap-3">
                    <p className={`text-[15px] transition-all font-light ${
                      task.completed ? 'text-neutral-600 line-through' : 'text-neutral-200'
                    }`}>
                      {task.title}
                    </p>

                    {task.importance && (task.importance === 'High' || task.importance === 'Max') && (
                      <div className="w-1.5 h-1.5 rounded-full bg-red-400/70 flex-shrink-0"></div>
                    )}

                    {overdue && (
                      <span className="text-xs text-red-400/70 font-light flex-shrink-0">
                        atrasada
                      </span>
                    )}

                    {project && (
                      <span
                        className="text-xs font-light flex-shrink-0"
                        style={{ color: project.color ? `${project.color}80` : '#666' }}
                      >
                        {project.name}
                      </span>
                    )}
                  </div>

                  <button
                    onClick={() => handleDeleteTask(task.id)}
                    className="opacity-0 group-hover:opacity-100 text-neutral-700 hover:text-neutral-400 transition-all flex-shrink-0"
                  >
                    <Trash2 size={15} strokeWidth={1.5} />
                  </button>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Kanban View - Simplified */}
      {view === 'kanban' && (
        <DndProvider backend={HTML5Backend}>
          <div className="grid grid-cols-3 gap-4 flex-1 overflow-hidden">
            {['A Fazer', 'Em Progresso', 'Concluído'].map((column, colIndex) => (
              <div
                key={column}
                className="flex flex-col rounded-lg bg-white/[0.02] p-4 animate-slide-up"
                style={{ animationDelay: `${colIndex * 0.08}s` }}
              >
                <div className="flex items-center gap-2 mb-4">
                  <h3 className="font-light text-white text-sm">{column}</h3>
                  <span className="ml-auto text-xs text-neutral-600 font-light">
                    {colIndex === 0 ? pendingTasks.length : colIndex === 2 ? completedTasks.length : 0}
                  </span>
                </div>
                <div className="flex-1 space-y-2 overflow-y-auto scrollbar-thin scrollbar-thumb-white/5 scrollbar-track-transparent">
                  {(colIndex === 0 ? pendingTasks : colIndex === 2 ? completedTasks : []).map((task) => {
                    const project = getProjectById(task.projectId);
                    const overdue = isTaskOverdue(task);

                    return (
                      <div
                        key={task.id}
                        className={`p-3 rounded-lg hover:bg-white/[0.03] cursor-pointer transition-all ${
                          task.completed ? 'opacity-40' : ''
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <button
                            onClick={() => toggleTaskCompletion(task.id)}
                            className={`
                              w-4 h-4 rounded-full flex items-center justify-center transition-all duration-200 flex-shrink-0 mt-0.5
                              ${task.completed
                                ? 'bg-white text-black'
                                : 'border border-neutral-700 hover:border-neutral-500'
                              }
                            `}
                          >
                            {task.completed && (
                              <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                              </svg>
                            )}
                          </button>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <p className={`text-sm font-light ${task.completed ? 'text-neutral-600 line-through' : 'text-neutral-200'}`}>
                                {task.title}
                              </p>
                              {task.importance && (task.importance === 'High' || task.importance === 'Max') && (
                                <div className="w-1.5 h-1.5 rounded-full bg-red-400/70"></div>
                              )}
                            </div>
                            {(overdue || project) && (
                              <div className="flex items-center gap-2 flex-wrap">
                                {overdue && (
                                  <span className="text-xs text-red-400/70 font-light">
                                    atrasada
                                  </span>
                                )}
                                {project && (
                                  <span
                                    className="text-xs font-light"
                                    style={{ color: project.color ? `${project.color}80` : '#666' }}
                                  >
                                    {project.name}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </DndProvider>
      )}

      {/* Priority View - Removed as it's now integrated into the filter */}

      {showCreationCard && (
        <TaskCreationCard
          onClose={() => setShowCreationCard(false)}
          onTaskCreated={() => triggerRefresh()}
        />
      )}
    </div>
  );
};

export default TasksList;
