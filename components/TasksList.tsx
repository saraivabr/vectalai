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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-lg p-6 rounded-2xl bg-neutral-900/95 border border-neutral-800/60 shadow-2xl animate-scale-in">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-semibold text-neutral-200">Nova Tarefa</h2>
          <button onClick={onClose} className="p-2 rounded-lg text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800/60 transition-all">
            <X size={20} />
          </button>
        </div>

        <div className="space-y-4">
          <input
            type="text"
            placeholder="Título da tarefa"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full p-4 rounded-xl bg-neutral-950/80 border border-neutral-800/60 text-neutral-200 placeholder-neutral-500 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all outline-none"
          />

          <div className="grid grid-cols-2 gap-4">
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="p-4 rounded-xl bg-neutral-950/80 border border-neutral-800/60 text-neutral-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all outline-none"
            />
            <select
              value={importance || ''}
              onChange={(e) => setImportance(e.target.value as Task['importance'])}
              className="p-4 rounded-xl bg-neutral-950/80 border border-neutral-800/60 text-neutral-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all outline-none"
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
            className="w-full p-4 rounded-xl bg-neutral-950/80 border border-neutral-800/60 text-neutral-200 placeholder-neutral-500 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all resize-none outline-none"
          />

          <select
            value={selectedProjectId || ''}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="w-full p-4 rounded-xl bg-neutral-950/80 border border-neutral-800/60 text-neutral-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all outline-none"
          >
            <option value="">Selecionar projeto (opcional)</option>
            {projects.map(project => (
              <option key={project.id} value={project.id}>{project.name}</option>
            ))}
          </select>

          <button
            onClick={handleCreate}
            className="w-full py-4 px-6 rounded-xl bg-gradient-to-r from-purple-500 to-blue-500 text-white font-medium hover:opacity-90 transition-all shadow-lg shadow-purple-500/20"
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
    <div className="flex flex-col h-full w-full mx-auto p-6 animate-fade-in bg-[#09090B]">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold text-neutral-200">
            <span className="text-neutral-500">ESCREVE.AI /</span> todas as tarefas
          </h1>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-neutral-900/60 border border-neutral-800/60">
            <span className="text-sm text-neutral-400">
              {completedTasks.length} / {filteredTasks.length}
            </span>
            <ChevronDown size={14} className="text-neutral-500" />
          </div>
        </div>

        <button
          onClick={() => setShowCreationCard(true)}
          className="w-10 h-10 rounded-full bg-white flex items-center justify-center hover:bg-neutral-100 transition-all shadow-lg"
          title="Adicionar tarefa"
        >
          <Plus size={20} className="text-black" />
        </button>
      </div>

      {/* Toolbar */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          {/* View Toggle */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-neutral-900/60 border border-neutral-800/60">
            <button
              onClick={() => setView('list')}
              className={`p-2 rounded-md transition-all ${
                view === 'list'
                  ? 'bg-neutral-800 text-neutral-200 border border-neutral-700'
                  : 'text-neutral-500 hover:text-neutral-300'
              }`}
              title="Lista"
            >
              <LayoutList size={16} />
            </button>
            <button
              onClick={() => setView('kanban')}
              className={`p-2 rounded-md transition-all ${
                view === 'kanban'
                  ? 'bg-neutral-800 text-neutral-200 border border-neutral-700'
                  : 'text-neutral-500 hover:text-neutral-300'
              }`}
              title="Kanban"
            >
              <LayoutGrid size={16} />
            </button>
          </div>

          {/* Priority Filter */}
          <div className="relative">
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as Task['importance'] | 'all')}
              className="appearance-none pl-9 pr-8 py-2 rounded-lg bg-neutral-900/60 border border-neutral-800/60 text-sm text-neutral-300 hover:border-neutral-700 transition-all outline-none cursor-pointer"
            >
              <option value="all">Prioridade</option>
              <option value="Max">Máxima</option>
              <option value="High">Alta</option>
              <option value="Med">Média</option>
              <option value="Low">Baixa</option>
              <option value="Min">Mínima</option>
            </select>
            <Filter size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500 pointer-events-none" />
            <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500 pointer-events-none" />
          </div>

          {/* Project Filter */}
          {projects.length > 0 && (
            <div className="relative">
              <select
                value={selectedProjectFilter}
                onChange={(e) => setSelectedProjectFilter(e.target.value)}
                className="appearance-none pl-3 pr-8 py-2 rounded-lg bg-neutral-900/60 border border-neutral-800/60 text-sm text-neutral-300 hover:border-neutral-700 transition-all outline-none cursor-pointer"
              >
                <option value="all">Todos os Projetos</option>
                {projects.map(project => (
                  <option key={project.id} value={project.id}>{project.name}</option>
                ))}
              </select>
              <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500 pointer-events-none" />
            </div>
          )}

          {/* Clear Filters Button */}
          {(priorityFilter !== 'all' || selectedProjectFilter !== 'all') && (
            <button
              onClick={() => {
                setPriorityFilter('all');
                setSelectedProjectFilter('all');
              }}
              className="px-3 py-2 rounded-lg bg-neutral-900/60 border border-neutral-800/60 text-xs text-neutral-400 hover:text-neutral-200 hover:border-neutral-700 transition-all"
            >
              Limpar Filtros
            </button>
          )}
        </div>

        <div className="relative ai-toolkit-dropdown">
          <button
            onClick={() => setShowAIToolkit(!showAIToolkit)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-purple-500 to-blue-500 text-white hover:opacity-90 transition-all"
          >
            <Sparkles size={16} />
            <span className="text-sm font-medium">AI Toolkit</span>
            <ChevronDown size={16} className={`transition-transform ${showAIToolkit ? 'rotate-180' : ''}`} />
          </button>

          {showAIToolkit && (
            <div className="absolute right-0 top-full mt-2 w-64 rounded-xl bg-neutral-900 border border-neutral-800 shadow-2xl z-50 overflow-hidden animate-scale-in">
              {aiToolkitActions.map((action) => (
                <button
                  key={action.id}
                  onClick={() => handleAIToolkitAction(action.id)}
                  className={`w-full px-4 py-3 flex items-center gap-3 transition-all ${
                    action.highlighted
                      ? 'bg-green-500/20 hover:bg-green-500/30 border-l-2 border-green-500'
                      : 'hover:bg-white/5'
                  }`}
                >
                  <span className="text-xl">{action.icon}</span>
                  <div className="flex-1 text-left">
                    <div className={`text-sm font-medium ${action.highlighted ? 'text-green-400' : 'text-neutral-200'}`}>
                      {action.label}
                    </div>
                    <div className="text-xs text-neutral-500">{action.description}</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Task List */}
      {view === 'list' && (
        <div className="flex-1 overflow-y-auto pr-2 space-y-2 scrollbar-thin scrollbar-thumb-neutral-800 scrollbar-track-transparent">
          {filteredTasks.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-purple-500/20 to-blue-500/20 flex items-center justify-center">
                <CheckCircle className="w-10 h-10 text-gray-600" />
              </div>
              <p className="text-xl font-semibold text-gray-400 mb-2">Nenhuma tarefa encontrada</p>
              <p className="text-gray-500">Ajuste os filtros ou crie uma nova tarefa</p>
            </div>
          ) : (
            filteredTasks.map((task, index) => {
              const project = getProjectById(task.projectId);
              const overdue = isTaskOverdue(task);

              return (
                <div
                  key={task.id}
                  className="group flex items-center gap-4 p-4 rounded-xl bg-neutral-900/40 border border-neutral-800/60 hover:border-neutral-700/60 transition-all duration-200 animate-slide-up"
                  style={{ animationDelay: `${index * 0.05}s` }}
                >
                  <button
                    onClick={() => toggleTaskCompletion(task.id)}
                    className={`
                      w-5 h-5 rounded-full flex items-center justify-center transition-all duration-300 flex-shrink-0
                      ${task.completed
                        ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white'
                        : 'border-2 border-neutral-600 hover:border-purple-500'
                      }
                    `}
                  >
                    {task.completed && (
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className={`font-medium transition-all ${
                        task.completed ? 'text-neutral-500 line-through' : 'text-neutral-200'
                      }`}>
                        {task.title}
                      </p>

                      {overdue && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-red-500/10 border border-red-500/20 text-red-400 text-xs">
                          <Calendar size={12} />
                          atrasada
                        </span>
                      )}

                      {project && (
                        <span
                          className="text-xs font-medium"
                          style={{ color: project.color || '#888' }}
                        >
                          {project.name}
                        </span>
                      )}
                    </div>
                  </div>

                  {task.importance && (
                    <Flag
                      size={16}
                      className={`flex-shrink-0 ${
                        task.importance === 'High' || task.importance === 'Max' ? 'text-red-500 fill-red-500' :
                        task.importance === 'Med' ? 'text-yellow-500 fill-yellow-500' :
                        'text-neutral-600 fill-neutral-600'
                      }`}
                    />
                  )}

                  <button
                    onClick={() => handleDeleteTask(task.id)}
                    className="opacity-0 group-hover:opacity-100 p-2 rounded-lg text-neutral-500 hover:text-red-400 hover:bg-red-500/10 transition-all flex-shrink-0"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Kanban View */}
      {view === 'kanban' && (
        <DndProvider backend={HTML5Backend}>
          <div className="grid grid-cols-3 gap-6 flex-1 overflow-hidden">
            {['A Fazer', 'Em Progresso', 'Concluído'].map((column, colIndex) => (
              <div
                key={column}
                className="flex flex-col rounded-2xl bg-neutral-900/40 border border-neutral-800/60 p-4 animate-slide-up"
                style={{ animationDelay: `${colIndex * 0.1}s` }}
              >
                <div className="flex items-center gap-2 mb-4">
                  <div className={`w-2 h-2 rounded-full ${colIndex === 0 ? 'bg-neutral-400' : colIndex === 1 ? 'bg-blue-400' : 'bg-green-400'}`}></div>
                  <h3 className="font-semibold text-neutral-200">{column}</h3>
                  <span className="ml-auto text-xs text-neutral-500 bg-neutral-900/60 px-2 py-1 rounded-full">
                    {colIndex === 0 ? pendingTasks.length : colIndex === 2 ? completedTasks.length : 0}
                  </span>
                </div>
                <div className="flex-1 space-y-3 overflow-y-auto scrollbar-thin scrollbar-thumb-neutral-800 scrollbar-track-transparent pr-2">
                  {(colIndex === 0 ? pendingTasks : colIndex === 2 ? completedTasks : []).map((task) => {
                    const project = getProjectById(task.projectId);
                    const overdue = isTaskOverdue(task);

                    return (
                      <div
                        key={task.id}
                        className="p-3 rounded-xl bg-neutral-900/60 border border-neutral-800/60 hover:border-neutral-700/60 cursor-pointer transition-all"
                      >
                        <div className="flex items-start gap-2 mb-2">
                          <button
                            onClick={() => toggleTaskCompletion(task.id)}
                            className={`
                              w-4 h-4 rounded-full flex items-center justify-center transition-all duration-300 flex-shrink-0 mt-0.5
                              ${task.completed
                                ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white'
                                : 'border-2 border-neutral-600 hover:border-purple-500'
                              }
                            `}
                          >
                            {task.completed && (
                              <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                              </svg>
                            )}
                          </button>
                          <p className={`text-sm font-medium flex-1 ${task.completed ? 'text-neutral-500 line-through' : 'text-neutral-200'}`}>
                            {task.title}
                          </p>
                          {task.importance && (
                            <Flag
                              size={14}
                              className={`flex-shrink-0 ${
                                task.importance === 'High' || task.importance === 'Max' ? 'text-red-500 fill-red-500' :
                                task.importance === 'Med' ? 'text-yellow-500 fill-yellow-500' :
                                'text-neutral-600 fill-neutral-600'
                              }`}
                            />
                          )}
                        </div>

                        {(task.dueDate || project) && (
                          <div className="flex items-center gap-2 mt-2 flex-wrap">
                            {overdue && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-red-500/10 border border-red-500/20 text-red-400 text-xs">
                                <Calendar size={10} />
                                atrasada
                              </span>
                            )}
                            {project && (
                              <span
                                className="text-xs font-medium"
                                style={{ color: project.color || '#888' }}
                              >
                                {project.name}
                              </span>
                            )}
                          </div>
                        )}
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
