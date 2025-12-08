# Vectal.ai Complete Features Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Implement all missing functionalities to create a full-featured Vectal.ai clone with AI assistant, task popup, reminders, teams, habits, and real-time automations.

**Architecture:** Next.js with Firebase Firestore backend, OpenRouter AI integration, modular component architecture with React Context for state management.

**Tech Stack:** Next.js 14, React 18, TypeScript, Firebase/Firestore, Tailwind CSS, OpenRouter API, Lucide React icons.

---

## Summary of Missing Features (Compared to Vectal.ai)

Based on analysis of the Vectal.ai interface and current codebase:

1. **Daily Task Popup** - Focus of the day modal with quick actions
2. **Reminders Module** - Independent reminders with recurrence
3. **Teams/Collaboration** - Multi-user support with RBAC
4. **Habits Tracking** - Habit creation and streak tracking
5. **Enhanced AI Agent** - JSON-structured responses with automated actions
6. **Real-time Workflow Execution** - Actual trigger execution
7. **Subtasks/Microtasks** - Nested task management with checkboxes
8. **Task Comments Section** - Progress notes on tasks
9. **Google Calendar Integration** - Sync with external calendars
10. **Delegation System** - Assign tasks to team members
11. **Stats Dashboard Enhancement** - Detailed analytics

---

## Task 1: Daily Task Popup (Focus of the Day)

**Files:**
- Create: `components/modals/DailyTaskPopup.tsx`
- Modify: `pages/_app.tsx:1-50`
- Modify: `utils/storage.ts:1-13`

**Step 1: Write failing test**

Create test file for popup behavior:

```typescript
// __tests__/DailyTaskPopup.test.tsx
import { render, screen, fireEvent } from '@testing-library/react';
import DailyTaskPopup from '../components/modals/DailyTaskPopup';

describe('DailyTaskPopup', () => {
  const mockTask = {
    id: '1',
    title: 'Test Task',
    description: 'Test description',
    completed: false,
    createdAt: new Date().toISOString(),
    importance: 'High' as const,
    dueDate: new Date().toISOString(),
    checklist: [
      { id: 's1', content: 'Subtask 1', completed: false },
      { id: 's2', content: 'Subtask 2', completed: true }
    ]
  };

  it('renders task title and details', () => {
    render(<DailyTaskPopup task={mockTask} onClose={() => {}} onComplete={() => {}} />);
    expect(screen.getByText('Test Task')).toBeInTheDocument();
    expect(screen.getByText('Test description')).toBeInTheDocument();
  });

  it('shows subtasks with checkboxes', () => {
    render(<DailyTaskPopup task={mockTask} onClose={() => {}} onComplete={() => {}} />);
    expect(screen.getByText('Subtask 1')).toBeInTheDocument();
    expect(screen.getByText('Subtask 2')).toBeInTheDocument();
  });

  it('calls onComplete when mark complete is clicked', () => {
    const onComplete = jest.fn();
    render(<DailyTaskPopup task={mockTask} onClose={() => {}} onComplete={onComplete} />);
    fireEvent.click(screen.getByText('Marcar como Concluída'));
    expect(onComplete).toHaveBeenCalled();
  });
});
```

**Step 2: Run test to verify it fails**

Run: `npm test -- --testPathPattern=DailyTaskPopup`
Expected: FAIL with "Cannot find module"

**Step 3: Write the DailyTaskPopup component**

```typescript
// components/modals/DailyTaskPopup.tsx
import React, { useState, useEffect } from 'react';
import { Task, Project, getProjects, updateTask } from '../../utils/storage';
import { X, CheckCircle, Edit, Clock, Bell, Users, MessageSquare, Calendar, Flag, ChevronRight } from 'lucide-react';

interface DailyTaskPopupProps {
  task: Task;
  onClose: () => void;
  onComplete: () => void;
  onEdit?: () => void;
  onAddReminder?: () => void;
  onDelegate?: () => void;
}

const DailyTaskPopup: React.FC<DailyTaskPopupProps> = ({
  task,
  onClose,
  onComplete,
  onEdit,
  onAddReminder,
  onDelegate
}) => {
  const [project, setProject] = useState<Project | null>(null);
  const [comment, setComment] = useState('');
  const [subtasks, setSubtasks] = useState(task.checklist || []);

  useEffect(() => {
    async function fetchProject() {
      if (task.projectId) {
        const projects = await getProjects();
        const found = projects.find((p: Project) => p.id === task.projectId);
        setProject(found || null);
      }
    }
    fetchProject();
  }, [task.projectId]);

  const toggleSubtask = async (subtaskId: string) => {
    const updated = subtasks.map(s =>
      s.id === subtaskId ? { ...s, completed: !s.completed } : s
    );
    setSubtasks(updated);
    await updateTask(task.id, { checklist: updated });
  };

  const completedSubtasks = subtasks.filter(s => s.completed).length;
  const totalSubtasks = subtasks.length;
  const progress = totalSubtasks > 0 ? (completedSubtasks / totalSubtasks) * 100 : 0;

  const getPriorityColor = (importance?: Task['importance']) => {
    switch (importance) {
      case 'Max': return 'text-red-500 bg-red-500/10 border-red-500/30';
      case 'High': return 'text-orange-500 bg-orange-500/10 border-orange-500/30';
      case 'Med': return 'text-yellow-500 bg-yellow-500/10 border-yellow-500/30';
      case 'Low': return 'text-blue-500 bg-blue-500/10 border-blue-500/30';
      case 'Min': return 'text-gray-500 bg-gray-500/10 border-gray-500/30';
      default: return 'text-gray-500 bg-gray-500/10 border-gray-500/30';
    }
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return null;
    const date = new Date(dateStr);
    return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && !task.completed;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-2xl mx-4 rounded-2xl bg-neutral-900 border border-neutral-800 shadow-2xl animate-scale-in overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-neutral-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center">
              <Flag size={20} className="text-white" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">Foco do Dia</h2>
              <p className="text-sm text-neutral-400">Tarefa prioritária</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-all"
          >
            <X size={20} />
          </button>
        </div>

        {/* Task Details */}
        <div className="p-6 space-y-6">
          {/* Title and Status */}
          <div>
            <h3 className="text-2xl font-bold text-white mb-2">{task.title}</h3>
            <div className="flex items-center gap-3 flex-wrap">
              {task.importance && (
                <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getPriorityColor(task.importance)}`}>
                  {task.importance === 'Max' ? 'Máxima' :
                   task.importance === 'High' ? 'Alta' :
                   task.importance === 'Med' ? 'Média' :
                   task.importance === 'Low' ? 'Baixa' : 'Mínima'}
                </span>
              )}
              {task.dueDate && (
                <span className={`flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium border ${
                  isOverdue ? 'text-red-400 bg-red-500/10 border-red-500/30' : 'text-neutral-400 bg-neutral-800 border-neutral-700'
                }`}>
                  <Calendar size={12} />
                  {formatDate(task.dueDate)}
                  {isOverdue && ' (Atrasada)'}
                </span>
              )}
              {project && (
                <span
                  className="px-3 py-1 rounded-full text-xs font-medium border border-neutral-700"
                  style={{ color: project.color || '#888' }}
                >
                  {project.name}
                </span>
              )}
            </div>
          </div>

          {/* Description */}
          {task.description && (
            <div className="p-4 rounded-xl bg-neutral-800/50 border border-neutral-700/50">
              <p className="text-neutral-300 text-sm leading-relaxed">{task.description}</p>
            </div>
          )}

          {/* Subtasks/Microtasks */}
          {subtasks.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-medium text-neutral-400">Subtarefas</h4>
                <span className="text-xs text-neutral-500">{completedSubtasks}/{totalSubtasks}</span>
              </div>

              {/* Progress Bar */}
              <div className="h-1.5 rounded-full bg-neutral-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-purple-500 to-blue-500 transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>

              <div className="space-y-2 max-h-48 overflow-y-auto">
                {subtasks.map(subtask => (
                  <button
                    key={subtask.id}
                    onClick={() => toggleSubtask(subtask.id)}
                    className="w-full flex items-center gap-3 p-3 rounded-lg bg-neutral-800/50 hover:bg-neutral-800 transition-all group"
                  >
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center transition-all ${
                      subtask.completed
                        ? 'bg-gradient-to-r from-purple-500 to-blue-500'
                        : 'border-2 border-neutral-600 group-hover:border-purple-500'
                    }`}>
                      {subtask.completed && (
                        <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </div>
                    <span className={`flex-1 text-left text-sm ${
                      subtask.completed ? 'text-neutral-500 line-through' : 'text-neutral-200'
                    }`}>
                      {subtask.content}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Comment Section */}
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-neutral-400 flex items-center gap-2">
              <MessageSquare size={14} />
              Comentário rápido
            </h4>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Adicione um comentário sobre o andamento..."
              className="w-full p-3 rounded-xl bg-neutral-800/50 border border-neutral-700/50 text-neutral-200 placeholder-neutral-500 text-sm resize-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all outline-none"
              rows={2}
            />
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <button
              onClick={onComplete}
              className="flex items-center justify-center gap-2 p-3 rounded-xl bg-gradient-to-r from-green-500 to-emerald-500 text-white font-medium hover:opacity-90 transition-all"
            >
              <CheckCircle size={18} />
              <span className="text-sm">Concluir</span>
            </button>
            <button
              onClick={onEdit}
              className="flex items-center justify-center gap-2 p-3 rounded-xl bg-neutral-800 text-neutral-300 hover:bg-neutral-700 transition-all"
            >
              <Edit size={18} />
              <span className="text-sm">Editar</span>
            </button>
            <button
              onClick={onAddReminder}
              className="flex items-center justify-center gap-2 p-3 rounded-xl bg-neutral-800 text-neutral-300 hover:bg-neutral-700 transition-all"
            >
              <Bell size={18} />
              <span className="text-sm">Lembrete</span>
            </button>
            <button
              onClick={onDelegate}
              className="flex items-center justify-center gap-2 p-3 rounded-xl bg-neutral-800 text-neutral-300 hover:bg-neutral-700 transition-all"
            >
              <Users size={18} />
              <span className="text-sm">Delegar</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DailyTaskPopup;
```

**Step 4: Add focus_of_day field to Task interface**

Modify `utils/storage.ts`:

```typescript
export interface Task {
  id: string;
  title: string;
  completed: boolean;
  createdAt: string;
  dueDate?: string;
  importance?: 'Min' | 'Low' | 'Med' | 'High' | 'Max';
  description?: string;
  checklist?: { id: string; content: string; completed: boolean }[];
  projectId?: string;
  recurring?: boolean;
  recurringDetails?: string;
  isFocusOfDay?: boolean; // NEW: Mark as focus of the day
  comments?: { id: string; content: string; createdAt: string }[]; // NEW: Task comments
}
```

**Step 5: Add getFocusOfDayTask function to storage.ts**

```typescript
export const getFocusOfDayTask = async (): Promise<Task | null> => {
  const tasks = await getTasks() as Task[];

  // First, check for explicitly set focus of day
  const focusTask = tasks.find(t => t.isFocusOfDay && !t.completed);
  if (focusTask) return focusTask;

  // Otherwise, get highest priority incomplete task
  const incompleteTasks = tasks.filter(t => !t.completed);
  if (incompleteTasks.length === 0) return null;

  // Sort by priority and due date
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

  return incompleteTasks[0] || null;
};

export const setFocusOfDayTask = async (taskId: string): Promise<void> => {
  const tasks = await getTasks() as Task[];

  // Clear previous focus
  for (const task of tasks) {
    if (task.isFocusOfDay && task.id !== taskId) {
      await updateTask(task.id, { isFocusOfDay: false });
    }
  }

  // Set new focus
  await updateTask(taskId, { isFocusOfDay: true });
};
```

**Step 6: Run test to verify it passes**

Run: `npm test -- --testPathPattern=DailyTaskPopup`
Expected: PASS

**Step 7: Commit**

```bash
git add components/modals/DailyTaskPopup.tsx utils/storage.ts __tests__/DailyTaskPopup.test.tsx
git commit -m "feat: add Daily Task Popup (Focus of the Day) component"
```

---

## Task 2: Reminders Module

**Files:**
- Create: `components/RemindersList.tsx`
- Create: `components/modals/ReminderModal.tsx`
- Create: `pages/reminders.tsx`
- Modify: `utils/storage.ts`
- Modify: `components/Sidebar.tsx`

**Step 1: Add Reminder interface to storage.ts**

```typescript
export interface Reminder {
  id?: string;
  title: string;
  description?: string;
  datetime: string; // ISO datetime
  recurrence?: 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly';
  notificationType: 'push' | 'email' | 'both';
  linkedTaskId?: string;
  linkedProjectId?: string;
  userId: string;
  status: 'pending' | 'triggered' | 'dismissed';
  createdAt: string;
}

// CRUD for Reminders
export const getReminders = async () => {
  const snapshot = await getDocs(collection(db, 'reminders'));
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};

export const addReminder = async (reminder: Reminder) => {
  return await addDoc(collection(db, 'reminders'), reminder);
};

export const updateReminder = async (id: string, data: Partial<Reminder>) => {
  return await updateDoc(doc(db, 'reminders', id), data);
};

export const deleteReminder = async (id: string) => {
  return await deleteDoc(doc(db, 'reminders', id));
};

export const getPendingReminders = async () => {
  const reminders = await getReminders() as Reminder[];
  const now = new Date();
  return reminders.filter(r =>
    r.status === 'pending' && new Date(r.datetime) <= now
  );
};
```

**Step 2: Create ReminderModal component**

```typescript
// components/modals/ReminderModal.tsx
import React, { useState, useEffect } from 'react';
import { Reminder, Task, Project, getTasks, getProjects, addReminder, updateReminder } from '../../utils/storage';
import { X, Bell, Calendar, RefreshCw, Link2 } from 'lucide-react';
import { auth } from '../../utils/firebase';

interface ReminderModalProps {
  reminder?: Reminder;
  linkedTaskId?: string;
  linkedProjectId?: string;
  onClose: () => void;
  onSave: () => void;
}

const ReminderModal: React.FC<ReminderModalProps> = ({
  reminder,
  linkedTaskId,
  linkedProjectId,
  onClose,
  onSave
}) => {
  const [title, setTitle] = useState(reminder?.title || '');
  const [description, setDescription] = useState(reminder?.description || '');
  const [datetime, setDatetime] = useState(reminder?.datetime?.slice(0, 16) || '');
  const [recurrence, setRecurrence] = useState<Reminder['recurrence']>(reminder?.recurrence || 'none');
  const [notificationType, setNotificationType] = useState<Reminder['notificationType']>(reminder?.notificationType || 'push');
  const [selectedTaskId, setSelectedTaskId] = useState(linkedTaskId || reminder?.linkedTaskId || '');
  const [selectedProjectId, setSelectedProjectId] = useState(linkedProjectId || reminder?.linkedProjectId || '');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);

  useEffect(() => {
    async function fetchData() {
      const [tasksData, projectsData] = await Promise.all([getTasks(), getProjects()]);
      setTasks(tasksData as Task[]);
      setProjects(projectsData as Project[]);
    }
    fetchData();
  }, []);

  const handleSave = async () => {
    if (!title.trim() || !datetime) return;

    const reminderData: Reminder = {
      title: title.trim(),
      description: description.trim() || undefined,
      datetime: new Date(datetime).toISOString(),
      recurrence,
      notificationType,
      linkedTaskId: selectedTaskId || undefined,
      linkedProjectId: selectedProjectId || undefined,
      userId: auth.currentUser?.uid || '',
      status: 'pending',
      createdAt: reminder?.createdAt || new Date().toISOString(),
    };

    if (reminder?.id) {
      await updateReminder(reminder.id, reminderData);
    } else {
      await addReminder(reminderData);
    }

    onSave();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-lg mx-4 p-6 rounded-2xl bg-neutral-900/95 border border-neutral-800/60 shadow-2xl animate-scale-in">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center">
              <Bell size={20} className="text-white" />
            </div>
            <h2 className="text-xl font-semibold text-neutral-200">
              {reminder ? 'Editar Lembrete' : 'Novo Lembrete'}
            </h2>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-all">
            <X size={20} />
          </button>
        </div>

        <div className="space-y-4">
          <input
            type="text"
            placeholder="Título do lembrete"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full p-4 rounded-xl bg-neutral-950/80 border border-neutral-800/60 text-neutral-200 placeholder-neutral-500 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 transition-all outline-none"
          />

          <textarea
            placeholder="Descrição (opcional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            className="w-full p-4 rounded-xl bg-neutral-950/80 border border-neutral-800/60 text-neutral-200 placeholder-neutral-500 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 transition-all resize-none outline-none"
          />

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-neutral-400 mb-2 flex items-center gap-2">
                <Calendar size={14} /> Data e Hora
              </label>
              <input
                type="datetime-local"
                value={datetime}
                onChange={(e) => setDatetime(e.target.value)}
                className="w-full p-3 rounded-xl bg-neutral-950/80 border border-neutral-800/60 text-neutral-200 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 transition-all outline-none"
              />
            </div>
            <div>
              <label className="block text-sm text-neutral-400 mb-2 flex items-center gap-2">
                <RefreshCw size={14} /> Recorrência
              </label>
              <select
                value={recurrence}
                onChange={(e) => setRecurrence(e.target.value as Reminder['recurrence'])}
                className="w-full p-3 rounded-xl bg-neutral-950/80 border border-neutral-800/60 text-neutral-200 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 transition-all outline-none"
              >
                <option value="none">Não repetir</option>
                <option value="daily">Diariamente</option>
                <option value="weekly">Semanalmente</option>
                <option value="monthly">Mensalmente</option>
                <option value="yearly">Anualmente</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm text-neutral-400 mb-2">Tipo de Notificação</label>
            <div className="flex gap-3">
              {(['push', 'email', 'both'] as const).map(type => (
                <button
                  key={type}
                  onClick={() => setNotificationType(type)}
                  className={`flex-1 p-3 rounded-xl border transition-all ${
                    notificationType === type
                      ? 'bg-amber-500/20 border-amber-500 text-amber-400'
                      : 'bg-neutral-950/80 border-neutral-800 text-neutral-400 hover:border-neutral-700'
                  }`}
                >
                  {type === 'push' ? 'Push' : type === 'email' ? 'Email' : 'Ambos'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-neutral-400 mb-2 flex items-center gap-2">
                <Link2 size={14} /> Vincular a Tarefa
              </label>
              <select
                value={selectedTaskId}
                onChange={(e) => setSelectedTaskId(e.target.value)}
                className="w-full p-3 rounded-xl bg-neutral-950/80 border border-neutral-800/60 text-neutral-200 focus:border-amber-500 transition-all outline-none"
              >
                <option value="">Nenhuma</option>
                {tasks.filter(t => !t.completed).map(task => (
                  <option key={task.id} value={task.id}>{task.title}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm text-neutral-400 mb-2 flex items-center gap-2">
                <Link2 size={14} /> Vincular a Projeto
              </label>
              <select
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="w-full p-3 rounded-xl bg-neutral-950/80 border border-neutral-800/60 text-neutral-200 focus:border-amber-500 transition-all outline-none"
              >
                <option value="">Nenhum</option>
                {projects.map(project => (
                  <option key={project.id} value={project.id}>{project.name}</option>
                ))}
              </select>
            </div>
          </div>

          <button
            onClick={handleSave}
            className="w-full py-4 px-6 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white font-medium hover:opacity-90 transition-all shadow-lg shadow-amber-500/20"
          >
            {reminder ? 'Salvar Alterações' : 'Criar Lembrete'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ReminderModal;
```

**Step 3: Create RemindersList component**

```typescript
// components/RemindersList.tsx
import React, { useState, useEffect } from 'react';
import { Reminder, Task, Project, getReminders, getTasks, getProjects, deleteReminder, updateReminder } from '../utils/storage';
import { useRefresh } from '../contexts/RefreshContext';
import ReminderModal from './modals/ReminderModal';
import { Bell, Plus, Trash2, Edit, Calendar, RefreshCw, Link2, CheckCircle } from 'lucide-react';

const RemindersList: React.FC = () => {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editingReminder, setEditingReminder] = useState<Reminder | undefined>();
  const { refreshKey, triggerRefresh } = useRefresh();

  useEffect(() => {
    async function fetchData() {
      const [remindersData, tasksData, projectsData] = await Promise.all([
        getReminders(),
        getTasks(),
        getProjects()
      ]);
      setReminders(remindersData as Reminder[]);
      setTasks(tasksData as Task[]);
      setProjects(projectsData as Project[]);
    }
    fetchData();
  }, [refreshKey]);

  const handleDelete = async (id: string) => {
    await deleteReminder(id);
    triggerRefresh();
  };

  const handleDismiss = async (id: string) => {
    await updateReminder(id, { status: 'dismissed' });
    triggerRefresh();
  };

  const getLinkedTask = (taskId?: string) => tasks.find(t => t.id === taskId);
  const getLinkedProject = (projectId?: string) => projects.find(p => p.id === projectId);

  const formatDateTime = (datetime: string) => {
    const date = new Date(datetime);
    return date.toLocaleString('pt-BR', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const isOverdue = (datetime: string, status: string) => {
    return status === 'pending' && new Date(datetime) < new Date();
  };

  const pendingReminders = reminders.filter(r => r.status === 'pending');
  const dismissedReminders = reminders.filter(r => r.status === 'dismissed');

  return (
    <div className="flex flex-col h-full w-full mx-auto p-6 animate-fade-in bg-[#09090B]">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center">
            <Bell size={20} className="text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-neutral-200">Lembretes</h1>
            <p className="text-sm text-neutral-500">{pendingReminders.length} pendentes</p>
          </div>
        </div>

        <button
          onClick={() => { setEditingReminder(undefined); setShowModal(true); }}
          className="w-10 h-10 rounded-full bg-white flex items-center justify-center hover:bg-neutral-100 transition-all shadow-lg"
        >
          <Plus size={20} className="text-black" />
        </button>
      </div>

      {/* Reminders List */}
      <div className="flex-1 overflow-y-auto space-y-3">
        {reminders.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-amber-500/20 to-orange-500/20 flex items-center justify-center">
              <Bell className="w-10 h-10 text-amber-600/50" />
            </div>
            <p className="text-xl font-semibold text-gray-400 mb-2">Nenhum lembrete</p>
            <p className="text-gray-500">Crie lembretes para não esquecer de nada</p>
          </div>
        ) : (
          <>
            {/* Pending Reminders */}
            {pendingReminders.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-medium text-neutral-400 px-2">Pendentes</h3>
                {pendingReminders.map(reminder => {
                  const linkedTask = getLinkedTask(reminder.linkedTaskId);
                  const linkedProject = getLinkedProject(reminder.linkedProjectId);
                  const overdue = isOverdue(reminder.datetime, reminder.status);

                  return (
                    <div
                      key={reminder.id}
                      className={`group p-4 rounded-xl border transition-all ${
                        overdue
                          ? 'bg-red-500/10 border-red-500/30'
                          : 'bg-neutral-900/40 border-neutral-800/60 hover:border-neutral-700/60'
                      }`}
                    >
                      <div className="flex items-start gap-4">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                          overdue ? 'bg-red-500/20' : 'bg-amber-500/20'
                        }`}>
                          <Bell size={18} className={overdue ? 'text-red-400' : 'text-amber-400'} />
                        </div>

                        <div className="flex-1 min-w-0">
                          <h4 className="font-medium text-neutral-200">{reminder.title}</h4>
                          {reminder.description && (
                            <p className="text-sm text-neutral-500 mt-1">{reminder.description}</p>
                          )}

                          <div className="flex items-center gap-3 mt-2 flex-wrap">
                            <span className={`flex items-center gap-1 text-xs ${
                              overdue ? 'text-red-400' : 'text-neutral-400'
                            }`}>
                              <Calendar size={12} />
                              {formatDateTime(reminder.datetime)}
                              {overdue && ' (Atrasado)'}
                            </span>

                            {reminder.recurrence !== 'none' && (
                              <span className="flex items-center gap-1 text-xs text-blue-400">
                                <RefreshCw size={12} />
                                {reminder.recurrence === 'daily' ? 'Diário' :
                                 reminder.recurrence === 'weekly' ? 'Semanal' :
                                 reminder.recurrence === 'monthly' ? 'Mensal' : 'Anual'}
                              </span>
                            )}

                            {linkedTask && (
                              <span className="flex items-center gap-1 text-xs text-purple-400">
                                <Link2 size={12} />
                                {linkedTask.title}
                              </span>
                            )}

                            {linkedProject && (
                              <span className="text-xs" style={{ color: linkedProject.color || '#888' }}>
                                {linkedProject.name}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-all">
                          <button
                            onClick={() => handleDismiss(reminder.id!)}
                            className="p-2 rounded-lg text-green-400 hover:bg-green-500/10 transition-all"
                            title="Marcar como concluído"
                          >
                            <CheckCircle size={16} />
                          </button>
                          <button
                            onClick={() => { setEditingReminder(reminder); setShowModal(true); }}
                            className="p-2 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-all"
                          >
                            <Edit size={16} />
                          </button>
                          <button
                            onClick={() => handleDelete(reminder.id!)}
                            className="p-2 rounded-lg text-neutral-400 hover:text-red-400 hover:bg-red-500/10 transition-all"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Dismissed Reminders */}
            {dismissedReminders.length > 0 && (
              <div className="space-y-2 mt-6">
                <h3 className="text-sm font-medium text-neutral-500 px-2">Concluídos</h3>
                {dismissedReminders.slice(0, 5).map(reminder => (
                  <div
                    key={reminder.id}
                    className="group p-4 rounded-xl bg-neutral-900/20 border border-neutral-800/40"
                  >
                    <div className="flex items-center gap-4">
                      <CheckCircle size={18} className="text-green-500" />
                      <span className="flex-1 text-neutral-500 line-through">{reminder.title}</span>
                      <button
                        onClick={() => handleDelete(reminder.id!)}
                        className="p-2 rounded-lg text-neutral-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {showModal && (
        <ReminderModal
          reminder={editingReminder}
          onClose={() => { setShowModal(false); setEditingReminder(undefined); }}
          onSave={() => triggerRefresh()}
        />
      )}
    </div>
  );
};

export default RemindersList;
```

**Step 4: Create reminders page**

```typescript
// pages/reminders.tsx
import React from 'react';
import Sidebar from '../components/Sidebar';
import RemindersList from '../components/RemindersList';
import RightSidebar from '../components/RightSidebar';

const RemindersPage: React.FC = () => {
  return (
    <div className="flex h-screen bg-[#09090B]">
      <Sidebar />
      <main className="flex-1 overflow-hidden">
        <RemindersList />
      </main>
      <RightSidebar />
    </div>
  );
};

export default RemindersPage;
```

**Step 5: Add Reminders link to Sidebar**

Add after the Habits button in `components/Sidebar.tsx`:

```typescript
<button
  onClick={() => router.push('/reminders')}
  className={`w-full flex items-center gap-1.5 text-lg md:text-[15px] px-2 py-1 rounded-md transition-all duration-200 ${
    router.pathname === '/reminders'
      ? 'bg-white/10 text-white font-medium'
      : 'bg-transparent text-text-primary hover:bg-white/5 hover:text-white'
  }`}
>
  <Bell size={14} />
  <span>Lembretes</span>
</button>
```

**Step 6: Commit**

```bash
git add components/RemindersList.tsx components/modals/ReminderModal.tsx pages/reminders.tsx utils/storage.ts components/Sidebar.tsx
git commit -m "feat: add complete Reminders module with CRUD and recurrence"
```

---

## Task 3: Habits Tracking Module

**Files:**
- Create: `components/HabitsList.tsx`
- Create: `components/modals/HabitModal.tsx`
- Create: `pages/habits.tsx`
- Modify: `utils/storage.ts`

**Step 1: Add Habit interface to storage.ts**

```typescript
export interface Habit {
  id?: string;
  name: string;
  description?: string;
  frequency: 'daily' | 'weekly' | 'custom';
  customDays?: number[]; // 0-6 for Sunday-Saturday
  targetCount: number; // times per frequency period
  currentStreak: number;
  longestStreak: number;
  completedDates: string[]; // ISO date strings
  color: string;
  icon?: string;
  userId: string;
  createdAt: string;
  isArchived?: boolean;
}

// CRUD for Habits
export const getHabits = async () => {
  const snapshot = await getDocs(collection(db, 'habits'));
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};

export const addHabit = async (habit: Habit) => {
  return await addDoc(collection(db, 'habits'), habit);
};

export const updateHabit = async (id: string, data: Partial<Habit>) => {
  return await updateDoc(doc(db, 'habits', id), data);
};

export const deleteHabit = async (id: string) => {
  return await deleteDoc(doc(db, 'habits', id));
};

export const completeHabitForDate = async (id: string, date: string) => {
  const habits = await getHabits() as Habit[];
  const habit = habits.find(h => h.id === id);
  if (!habit) return;

  const dateStr = new Date(date).toISOString().split('T')[0];
  const completedDates = habit.completedDates || [];

  if (completedDates.includes(dateStr)) {
    // Already completed, remove it
    const updated = completedDates.filter(d => d !== dateStr);
    await updateHabit(id, { completedDates: updated });
  } else {
    // Add completion
    const updated = [...completedDates, dateStr];

    // Calculate streak
    let streak = 1;
    const sortedDates = updated.sort((a, b) => new Date(b).getTime() - new Date(a).getTime());

    for (let i = 1; i < sortedDates.length; i++) {
      const prevDate = new Date(sortedDates[i - 1]);
      const currDate = new Date(sortedDates[i]);
      const diffDays = Math.floor((prevDate.getTime() - currDate.getTime()) / (1000 * 60 * 60 * 24));

      if (diffDays === 1) {
        streak++;
      } else {
        break;
      }
    }

    await updateHabit(id, {
      completedDates: updated,
      currentStreak: streak,
      longestStreak: Math.max(habit.longestStreak || 0, streak)
    });
  }
};
```

**Step 2: Create HabitModal component**

```typescript
// components/modals/HabitModal.tsx
import React, { useState } from 'react';
import { Habit, addHabit, updateHabit } from '../../utils/storage';
import { X, Target, Palette } from 'lucide-react';
import { auth } from '../../utils/firebase';

interface HabitModalProps {
  habit?: Habit;
  onClose: () => void;
  onSave: () => void;
}

const COLORS = [
  '#ef4444', '#f97316', '#f59e0b', '#eab308',
  '#84cc16', '#22c55e', '#14b8a6', '#06b6d4',
  '#0ea5e9', '#3b82f6', '#6366f1', '#8b5cf6',
  '#a855f7', '#d946ef', '#ec4899', '#f43f5e'
];

const DAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

const HabitModal: React.FC<HabitModalProps> = ({ habit, onClose, onSave }) => {
  const [name, setName] = useState(habit?.name || '');
  const [description, setDescription] = useState(habit?.description || '');
  const [frequency, setFrequency] = useState<Habit['frequency']>(habit?.frequency || 'daily');
  const [customDays, setCustomDays] = useState<number[]>(habit?.customDays || [1, 2, 3, 4, 5]);
  const [targetCount, setTargetCount] = useState(habit?.targetCount || 1);
  const [color, setColor] = useState(habit?.color || COLORS[5]);

  const toggleDay = (day: number) => {
    setCustomDays(prev =>
      prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day].sort()
    );
  };

  const handleSave = async () => {
    if (!name.trim()) return;

    const habitData: Habit = {
      name: name.trim(),
      description: description.trim() || undefined,
      frequency,
      customDays: frequency === 'custom' ? customDays : undefined,
      targetCount,
      currentStreak: habit?.currentStreak || 0,
      longestStreak: habit?.longestStreak || 0,
      completedDates: habit?.completedDates || [],
      color,
      userId: auth.currentUser?.uid || '',
      createdAt: habit?.createdAt || new Date().toISOString(),
    };

    if (habit?.id) {
      await updateHabit(habit.id, habitData);
    } else {
      await addHabit(habitData);
    }

    onSave();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-lg mx-4 p-6 rounded-2xl bg-neutral-900/95 border border-neutral-800/60 shadow-2xl animate-scale-in">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{ backgroundColor: `${color}20` }}
            >
              <Target size={20} style={{ color }} />
            </div>
            <h2 className="text-xl font-semibold text-neutral-200">
              {habit ? 'Editar Hábito' : 'Novo Hábito'}
            </h2>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-all">
            <X size={20} />
          </button>
        </div>

        <div className="space-y-4">
          <input
            type="text"
            placeholder="Nome do hábito"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full p-4 rounded-xl bg-neutral-950/80 border border-neutral-800/60 text-neutral-200 placeholder-neutral-500 focus:border-green-500 focus:ring-2 focus:ring-green-500/20 transition-all outline-none"
          />

          <textarea
            placeholder="Descrição (opcional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            className="w-full p-4 rounded-xl bg-neutral-950/80 border border-neutral-800/60 text-neutral-200 placeholder-neutral-500 focus:border-green-500 focus:ring-2 focus:ring-green-500/20 transition-all resize-none outline-none"
          />

          <div>
            <label className="block text-sm text-neutral-400 mb-2">Frequência</label>
            <div className="flex gap-2">
              {(['daily', 'weekly', 'custom'] as const).map(freq => (
                <button
                  key={freq}
                  onClick={() => setFrequency(freq)}
                  className={`flex-1 p-3 rounded-xl border transition-all ${
                    frequency === freq
                      ? 'bg-green-500/20 border-green-500 text-green-400'
                      : 'bg-neutral-950/80 border-neutral-800 text-neutral-400 hover:border-neutral-700'
                  }`}
                >
                  {freq === 'daily' ? 'Diário' : freq === 'weekly' ? 'Semanal' : 'Personalizado'}
                </button>
              ))}
            </div>
          </div>

          {frequency === 'custom' && (
            <div>
              <label className="block text-sm text-neutral-400 mb-2">Dias da Semana</label>
              <div className="flex gap-2">
                {DAYS.map((day, index) => (
                  <button
                    key={index}
                    onClick={() => toggleDay(index)}
                    className={`flex-1 p-2 rounded-lg text-sm transition-all ${
                      customDays.includes(index)
                        ? 'bg-green-500/20 border border-green-500 text-green-400'
                        : 'bg-neutral-950/80 border border-neutral-800 text-neutral-500 hover:border-neutral-700'
                    }`}
                  >
                    {day}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm text-neutral-400 mb-2">Meta (vezes por período)</label>
            <input
              type="number"
              min={1}
              max={10}
              value={targetCount}
              onChange={(e) => setTargetCount(parseInt(e.target.value) || 1)}
              className="w-full p-3 rounded-xl bg-neutral-950/80 border border-neutral-800/60 text-neutral-200 focus:border-green-500 transition-all outline-none"
            />
          </div>

          <div>
            <label className="block text-sm text-neutral-400 mb-2 flex items-center gap-2">
              <Palette size={14} /> Cor
            </label>
            <div className="grid grid-cols-8 gap-2">
              {COLORS.map(c => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  className={`w-8 h-8 rounded-lg transition-all ${
                    color === c ? 'ring-2 ring-white ring-offset-2 ring-offset-neutral-900' : ''
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <button
            onClick={handleSave}
            className="w-full py-4 px-6 rounded-xl bg-gradient-to-r from-green-500 to-emerald-500 text-white font-medium hover:opacity-90 transition-all shadow-lg shadow-green-500/20"
          >
            {habit ? 'Salvar Alterações' : 'Criar Hábito'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default HabitModal;
```

**Step 3: Create HabitsList component**

```typescript
// components/HabitsList.tsx
import React, { useState, useEffect } from 'react';
import { Habit, getHabits, deleteHabit, completeHabitForDate } from '../utils/storage';
import { useRefresh } from '../contexts/RefreshContext';
import HabitModal from './modals/HabitModal';
import { Target, Plus, Trash2, Edit, Flame, Trophy, Calendar, Check } from 'lucide-react';

const HabitsList: React.FC = () => {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | undefined>();
  const { refreshKey, triggerRefresh } = useRefresh();

  // Get last 7 days
  const getLast7Days = () => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      days.push({
        date: date.toISOString().split('T')[0],
        dayName: date.toLocaleDateString('pt-BR', { weekday: 'short' }).slice(0, 3),
        dayNum: date.getDate()
      });
    }
    return days;
  };

  const last7Days = getLast7Days();

  useEffect(() => {
    async function fetchData() {
      const habitsData = await getHabits();
      setHabits((habitsData as Habit[]).filter(h => !h.isArchived));
    }
    fetchData();
  }, [refreshKey]);

  const handleDelete = async (id: string) => {
    await deleteHabit(id);
    triggerRefresh();
  };

  const handleToggleDay = async (habitId: string, date: string) => {
    await completeHabitForDate(habitId, date);
    triggerRefresh();
  };

  const isCompleted = (habit: Habit, date: string) => {
    return habit.completedDates?.includes(date) || false;
  };

  return (
    <div className="flex flex-col h-full w-full mx-auto p-6 animate-fade-in bg-[#09090B]">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center">
            <Target size={20} className="text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-neutral-200">Hábitos</h1>
            <p className="text-sm text-neutral-500">{habits.length} hábitos ativos</p>
          </div>
        </div>

        <button
          onClick={() => { setEditingHabit(undefined); setShowModal(true); }}
          className="w-10 h-10 rounded-full bg-white flex items-center justify-center hover:bg-neutral-100 transition-all shadow-lg"
        >
          <Plus size={20} className="text-black" />
        </button>
      </div>

      {/* Days Header */}
      <div className="grid grid-cols-[1fr,repeat(7,48px)] gap-2 mb-4 px-4">
        <div />
        {last7Days.map(day => (
          <div key={day.date} className="text-center">
            <p className="text-xs text-neutral-500 uppercase">{day.dayName}</p>
            <p className="text-sm text-neutral-300">{day.dayNum}</p>
          </div>
        ))}
      </div>

      {/* Habits List */}
      <div className="flex-1 overflow-y-auto space-y-3">
        {habits.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-green-500/20 to-emerald-500/20 flex items-center justify-center">
              <Target className="w-10 h-10 text-green-600/50" />
            </div>
            <p className="text-xl font-semibold text-gray-400 mb-2">Nenhum hábito</p>
            <p className="text-gray-500">Crie hábitos para construir sua rotina</p>
          </div>
        ) : (
          habits.map(habit => {
            const completedCount = last7Days.filter(d => isCompleted(habit, d.date)).length;

            return (
              <div
                key={habit.id}
                className="group grid grid-cols-[1fr,repeat(7,48px)] gap-2 p-4 rounded-xl bg-neutral-900/40 border border-neutral-800/60 hover:border-neutral-700/60 transition-all items-center"
              >
                {/* Habit Info */}
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{ backgroundColor: `${habit.color}20` }}
                  >
                    <Target size={18} style={{ color: habit.color }} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h4 className="font-medium text-neutral-200 truncate">{habit.name}</h4>
                      {habit.currentStreak > 0 && (
                        <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-orange-500/20 text-orange-400 text-xs">
                          <Flame size={12} />
                          {habit.currentStreak}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-neutral-500">
                      <span>{completedCount}/7 esta semana</span>
                      {habit.longestStreak > 0 && (
                        <span className="flex items-center gap-1">
                          <Trophy size={10} /> {habit.longestStreak} max
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all">
                    <button
                      onClick={() => { setEditingHabit(habit); setShowModal(true); }}
                      className="p-2 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-all"
                    >
                      <Edit size={14} />
                    </button>
                    <button
                      onClick={() => handleDelete(habit.id!)}
                      className="p-2 rounded-lg text-neutral-400 hover:text-red-400 hover:bg-red-500/10 transition-all"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {/* Day Checkboxes */}
                {last7Days.map(day => {
                  const completed = isCompleted(habit, day.date);
                  return (
                    <button
                      key={day.date}
                      onClick={() => handleToggleDay(habit.id!, day.date)}
                      className={`w-10 h-10 mx-auto rounded-xl flex items-center justify-center transition-all ${
                        completed
                          ? 'text-white'
                          : 'bg-neutral-800/50 border border-neutral-700/50 hover:border-neutral-600'
                      }`}
                      style={completed ? { backgroundColor: habit.color } : {}}
                    >
                      {completed && <Check size={18} />}
                    </button>
                  );
                })}
              </div>
            );
          })
        )}
      </div>

      {showModal && (
        <HabitModal
          habit={editingHabit}
          onClose={() => { setShowModal(false); setEditingHabit(undefined); }}
          onSave={() => triggerRefresh()}
        />
      )}
    </div>
  );
};

export default HabitsList;
```

**Step 4: Create habits page**

```typescript
// pages/habits.tsx
import React from 'react';
import Sidebar from '../components/Sidebar';
import HabitsList from '../components/HabitsList';
import RightSidebar from '../components/RightSidebar';

const HabitsPage: React.FC = () => {
  return (
    <div className="flex h-screen bg-[#09090B]">
      <Sidebar />
      <main className="flex-1 overflow-hidden">
        <HabitsList />
      </main>
      <RightSidebar />
    </div>
  );
};

export default HabitsPage;
```

**Step 5: Update Sidebar to include Habits link**

The Habits button already exists in the Sidebar, ensure it links to `/habits`.

**Step 6: Commit**

```bash
git add components/HabitsList.tsx components/modals/HabitModal.tsx pages/habits.tsx utils/storage.ts
git commit -m "feat: add Habits tracking module with streaks and weekly view"
```

---

## Task 4: Teams/Collaboration Module

**Files:**
- Create: `components/TeamsList.tsx`
- Create: `components/modals/TeamModal.tsx`
- Create: `pages/teams.tsx`
- Modify: `utils/storage.ts`
- Modify: `components/Sidebar.tsx`

**Step 1: Add Team and TeamMember interfaces to storage.ts**

```typescript
export interface TeamMember {
  id: string;
  email: string;
  name: string;
  role: 'owner' | 'admin' | 'member';
  joinedAt: string;
  avatarUrl?: string;
}

export interface Team {
  id?: string;
  name: string;
  description?: string;
  ownerId: string;
  members: TeamMember[];
  color: string;
  createdAt: string;
}

// CRUD for Teams
export const getTeams = async () => {
  const snapshot = await getDocs(collection(db, 'teams'));
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};

export const addTeam = async (team: Team) => {
  return await addDoc(collection(db, 'teams'), team);
};

export const updateTeam = async (id: string, data: Partial<Team>) => {
  return await updateDoc(doc(db, 'teams', id), data);
};

export const deleteTeam = async (id: string) => {
  return await deleteDoc(doc(db, 'teams', id));
};

export const getUserTeams = async (userId: string) => {
  const teams = await getTeams() as Team[];
  return teams.filter(t =>
    t.ownerId === userId || t.members.some(m => m.id === userId)
  );
};

export const addTeamMember = async (teamId: string, member: TeamMember) => {
  const teams = await getTeams() as Team[];
  const team = teams.find(t => t.id === teamId);
  if (!team) return;

  const updatedMembers = [...team.members, member];
  await updateTeam(teamId, { members: updatedMembers });
};

export const removeTeamMember = async (teamId: string, memberId: string) => {
  const teams = await getTeams() as Team[];
  const team = teams.find(t => t.id === teamId);
  if (!team) return;

  const updatedMembers = team.members.filter(m => m.id !== memberId);
  await updateTeam(teamId, { members: updatedMembers });
};
```

**Step 2: Modify Task interface to support assignment**

Add to Task interface in `utils/storage.ts`:

```typescript
export interface Task {
  // ... existing fields
  assigneeId?: string; // User ID of assigned team member
  teamId?: string; // Team this task belongs to
}
```

**Step 3: Create TeamModal component**

```typescript
// components/modals/TeamModal.tsx
import React, { useState } from 'react';
import { Team, TeamMember, addTeam, updateTeam } from '../../utils/storage';
import { X, Users, Palette, UserPlus, Trash2 } from 'lucide-react';
import { auth } from '../../utils/firebase';

interface TeamModalProps {
  team?: Team;
  onClose: () => void;
  onSave: () => void;
}

const COLORS = [
  '#ef4444', '#f97316', '#eab308', '#22c55e',
  '#14b8a6', '#0ea5e9', '#6366f1', '#a855f7'
];

const TeamModal: React.FC<TeamModalProps> = ({ team, onClose, onSave }) => {
  const [name, setName] = useState(team?.name || '');
  const [description, setDescription] = useState(team?.description || '');
  const [color, setColor] = useState(team?.color || COLORS[4]);
  const [members, setMembers] = useState<TeamMember[]>(team?.members || []);
  const [newMemberEmail, setNewMemberEmail] = useState('');

  const handleAddMember = () => {
    if (!newMemberEmail.trim()) return;

    const newMember: TeamMember = {
      id: `temp-${Date.now()}`,
      email: newMemberEmail.trim(),
      name: newMemberEmail.split('@')[0],
      role: 'member',
      joinedAt: new Date().toISOString()
    };

    setMembers([...members, newMember]);
    setNewMemberEmail('');
  };

  const handleRemoveMember = (memberId: string) => {
    setMembers(members.filter(m => m.id !== memberId));
  };

  const handleSave = async () => {
    if (!name.trim()) return;

    const currentUser = auth.currentUser;
    if (!currentUser) return;

    const teamData: Team = {
      name: name.trim(),
      description: description.trim() || undefined,
      ownerId: team?.ownerId || currentUser.uid,
      members: members,
      color,
      createdAt: team?.createdAt || new Date().toISOString(),
    };

    if (team?.id) {
      await updateTeam(team.id, teamData);
    } else {
      await addTeam(teamData);
    }

    onSave();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-lg mx-4 p-6 rounded-2xl bg-neutral-900/95 border border-neutral-800/60 shadow-2xl animate-scale-in">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{ backgroundColor: `${color}20` }}
            >
              <Users size={20} style={{ color }} />
            </div>
            <h2 className="text-xl font-semibold text-neutral-200">
              {team ? 'Editar Equipe' : 'Nova Equipe'}
            </h2>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-all">
            <X size={20} />
          </button>
        </div>

        <div className="space-y-4">
          <input
            type="text"
            placeholder="Nome da equipe"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full p-4 rounded-xl bg-neutral-950/80 border border-neutral-800/60 text-neutral-200 placeholder-neutral-500 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all outline-none"
          />

          <textarea
            placeholder="Descrição (opcional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            className="w-full p-4 rounded-xl bg-neutral-950/80 border border-neutral-800/60 text-neutral-200 placeholder-neutral-500 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all resize-none outline-none"
          />

          <div>
            <label className="block text-sm text-neutral-400 mb-2 flex items-center gap-2">
              <Palette size={14} /> Cor
            </label>
            <div className="flex gap-2">
              {COLORS.map(c => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  className={`w-8 h-8 rounded-lg transition-all ${
                    color === c ? 'ring-2 ring-white ring-offset-2 ring-offset-neutral-900' : ''
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          {/* Members Section */}
          <div>
            <label className="block text-sm text-neutral-400 mb-2 flex items-center gap-2">
              <UserPlus size={14} /> Membros
            </label>

            <div className="flex gap-2 mb-3">
              <input
                type="email"
                placeholder="Email do membro"
                value={newMemberEmail}
                onChange={(e) => setNewMemberEmail(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddMember()}
                className="flex-1 p-3 rounded-xl bg-neutral-950/80 border border-neutral-800/60 text-neutral-200 placeholder-neutral-500 focus:border-cyan-500 transition-all outline-none"
              />
              <button
                onClick={handleAddMember}
                className="px-4 py-3 rounded-xl bg-cyan-500/20 text-cyan-400 hover:bg-cyan-500/30 transition-all"
              >
                <UserPlus size={18} />
              </button>
            </div>

            {members.length > 0 && (
              <div className="space-y-2 max-h-32 overflow-y-auto">
                {members.map(member => (
                  <div
                    key={member.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-neutral-800/50"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-neutral-700 flex items-center justify-center text-sm text-neutral-300">
                        {member.name[0].toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm text-neutral-200">{member.name}</p>
                        <p className="text-xs text-neutral-500">{member.email}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleRemoveMember(member.id)}
                      className="p-2 rounded-lg text-neutral-400 hover:text-red-400 hover:bg-red-500/10 transition-all"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={handleSave}
            className="w-full py-4 px-6 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 text-white font-medium hover:opacity-90 transition-all shadow-lg shadow-cyan-500/20"
          >
            {team ? 'Salvar Alterações' : 'Criar Equipe'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default TeamModal;
```

**Step 4: Create TeamsList component**

```typescript
// components/TeamsList.tsx
import React, { useState, useEffect } from 'react';
import { Team, getTeams, deleteTeam, Task, getTasks } from '../utils/storage';
import { useRefresh } from '../contexts/RefreshContext';
import TeamModal from './modals/TeamModal';
import { Users, Plus, Trash2, Edit, Crown, UserCircle } from 'lucide-react';
import { auth } from '../utils/firebase';

const TeamsList: React.FC = () => {
  const [teams, setTeams] = useState<Team[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editingTeam, setEditingTeam] = useState<Team | undefined>();
  const { refreshKey, triggerRefresh } = useRefresh();

  useEffect(() => {
    async function fetchData() {
      const [teamsData, tasksData] = await Promise.all([getTeams(), getTasks()]);
      setTeams(teamsData as Team[]);
      setTasks(tasksData as Task[]);
    }
    fetchData();
  }, [refreshKey]);

  const handleDelete = async (id: string) => {
    await deleteTeam(id);
    triggerRefresh();
  };

  const getTeamTaskCount = (teamId: string) => {
    return tasks.filter(t => t.teamId === teamId).length;
  };

  const currentUserId = auth.currentUser?.uid;

  return (
    <div className="flex flex-col h-full w-full mx-auto p-6 animate-fade-in bg-[#09090B]">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-500 flex items-center justify-center">
            <Users size={20} className="text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-neutral-200">Equipes</h1>
            <p className="text-sm text-neutral-500">{teams.length} equipes</p>
          </div>
        </div>

        <button
          onClick={() => { setEditingTeam(undefined); setShowModal(true); }}
          className="w-10 h-10 rounded-full bg-white flex items-center justify-center hover:bg-neutral-100 transition-all shadow-lg"
        >
          <Plus size={20} className="text-black" />
        </button>
      </div>

      {/* Teams Grid */}
      <div className="flex-1 overflow-y-auto">
        {teams.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-blue-500/20 flex items-center justify-center">
              <Users className="w-10 h-10 text-cyan-600/50" />
            </div>
            <p className="text-xl font-semibold text-gray-400 mb-2">Nenhuma equipe</p>
            <p className="text-gray-500">Crie equipes para colaborar em projetos</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {teams.map(team => {
              const isOwner = team.ownerId === currentUserId;
              const taskCount = getTeamTaskCount(team.id!);

              return (
                <div
                  key={team.id}
                  className="group p-5 rounded-xl bg-neutral-900/40 border border-neutral-800/60 hover:border-neutral-700/60 transition-all"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center"
                      style={{ backgroundColor: `${team.color}20` }}
                    >
                      <Users size={24} style={{ color: team.color }} />
                    </div>
                    {isOwner && (
                      <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-amber-500/20 text-amber-400 text-xs">
                        <Crown size={12} />
                        Owner
                      </div>
                    )}
                  </div>

                  <h3 className="text-lg font-semibold text-neutral-200 mb-1">{team.name}</h3>
                  {team.description && (
                    <p className="text-sm text-neutral-500 mb-4 line-clamp-2">{team.description}</p>
                  )}

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex -space-x-2">
                        {team.members.slice(0, 3).map((member, idx) => (
                          <div
                            key={member.id}
                            className="w-7 h-7 rounded-full bg-neutral-700 border-2 border-neutral-900 flex items-center justify-center text-xs text-neutral-300"
                            style={{ zIndex: 3 - idx }}
                          >
                            {member.name[0].toUpperCase()}
                          </div>
                        ))}
                        {team.members.length > 3 && (
                          <div className="w-7 h-7 rounded-full bg-neutral-700 border-2 border-neutral-900 flex items-center justify-center text-xs text-neutral-400">
                            +{team.members.length - 3}
                          </div>
                        )}
                      </div>
                      <span className="text-xs text-neutral-500">
                        {team.members.length + 1} membros
                      </span>
                    </div>

                    <span className="text-xs text-neutral-500">
                      {taskCount} tarefas
                    </span>
                  </div>

                  {isOwner && (
                    <div className="flex items-center gap-2 mt-4 pt-4 border-t border-neutral-800/60 opacity-0 group-hover:opacity-100 transition-all">
                      <button
                        onClick={() => { setEditingTeam(team); setShowModal(true); }}
                        className="flex-1 flex items-center justify-center gap-2 p-2 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-all"
                      >
                        <Edit size={14} />
                        Editar
                      </button>
                      <button
                        onClick={() => handleDelete(team.id!)}
                        className="flex-1 flex items-center justify-center gap-2 p-2 rounded-lg text-neutral-400 hover:text-red-400 hover:bg-red-500/10 transition-all"
                      >
                        <Trash2 size={14} />
                        Excluir
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {showModal && (
        <TeamModal
          team={editingTeam}
          onClose={() => { setShowModal(false); setEditingTeam(undefined); }}
          onSave={() => triggerRefresh()}
        />
      )}
    </div>
  );
};

export default TeamsList;
```

**Step 5: Create teams page**

```typescript
// pages/teams.tsx
import React from 'react';
import Sidebar from '../components/Sidebar';
import TeamsList from '../components/TeamsList';
import RightSidebar from '../components/RightSidebar';

const TeamsPage: React.FC = () => {
  return (
    <div className="flex h-screen bg-[#09090B]">
      <Sidebar />
      <main className="flex-1 overflow-hidden">
        <TeamsList />
      </main>
      <RightSidebar />
    </div>
  );
};

export default TeamsPage;
```

**Step 6: Add Teams link to Sidebar**

Add after Habits button in Sidebar:

```typescript
<button
  onClick={() => router.push('/teams')}
  className={`w-full flex items-center gap-1.5 text-lg md:text-[15px] px-2 py-1 rounded-md transition-all duration-200 ${
    router.pathname === '/teams'
      ? 'bg-white/10 text-white font-medium'
      : 'bg-transparent text-text-primary hover:bg-white/5 hover:text-white'
  }`}
>
  <Users size={14} />
  <span>Equipes</span>
</button>
```

**Step 7: Commit**

```bash
git add components/TeamsList.tsx components/modals/TeamModal.tsx pages/teams.tsx utils/storage.ts components/Sidebar.tsx
git commit -m "feat: add Teams/Collaboration module with members and RBAC"
```

---

## Task 5: Enhanced AI Agent with JSON Structured Responses

**Files:**
- Modify: `pages/api/chat.ts`
- Modify: `utils/ai.ts`
- Create: `utils/aiActions.ts`

**Step 1: Create AI Actions utility**

```typescript
// utils/aiActions.ts
import { addTask, updateTask, deleteTask, addReminder, addNote, addIdea, addProject, Task, Reminder } from './storage';

export interface AIAction {
  type: 'create_task' | 'update_task' | 'delete_task' | 'create_reminder' | 'create_note' | 'create_idea' | 'create_project' | 'list_tasks' | 'none';
  data?: any;
  message: string;
}

export interface AIResponse {
  message: string;
  actions: AIAction[];
  suggestions?: string[];
}

export const executeAIAction = async (action: AIAction): Promise<boolean> => {
  try {
    switch (action.type) {
      case 'create_task':
        await addTask({
          ...action.data,
          completed: false,
          createdAt: new Date().toISOString()
        } as Task);
        return true;

      case 'update_task':
        if (action.data?.id) {
          await updateTask(action.data.id, action.data);
          return true;
        }
        return false;

      case 'delete_task':
        if (action.data?.id) {
          await deleteTask(action.data.id);
          return true;
        }
        return false;

      case 'create_reminder':
        await addReminder({
          ...action.data,
          status: 'pending',
          createdAt: new Date().toISOString()
        } as Reminder);
        return true;

      case 'create_note':
        await addNote({
          ...action.data,
          createdAt: new Date().toISOString()
        });
        return true;

      case 'create_idea':
        await addIdea({
          ...action.data,
          createdAt: new Date().toISOString()
        });
        return true;

      case 'create_project':
        await addProject({
          ...action.data,
          createdAt: new Date().toISOString()
        });
        return true;

      default:
        return false;
    }
  } catch (error) {
    console.error('Error executing AI action:', error);
    return false;
  }
};

export const parseAIResponse = (response: string): AIResponse => {
  try {
    // Try to parse JSON from response
    const jsonMatch = response.match(/```json\n?([\s\S]*?)\n?```/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[1]);
      return parsed as AIResponse;
    }

    // Try direct JSON parse
    if (response.trim().startsWith('{')) {
      const parsed = JSON.parse(response);
      return parsed as AIResponse;
    }

    // Return as plain message
    return {
      message: response,
      actions: []
    };
  } catch {
    return {
      message: response,
      actions: []
    };
  }
};
```

**Step 2: Update chat API with structured response system prompt**

Modify `pages/api/chat.ts`:

```typescript
// Add after line 166, before the fetch call
const systemPrompt = `Você é o assistente Vectal, um assistente de produtividade inteligente.

IMPORTANTE: Sempre responda em formato JSON estruturado quando o usuário solicitar ações:

{
  "message": "Sua mensagem em linguagem natural aqui",
  "actions": [
    {
      "type": "create_task" | "update_task" | "delete_task" | "create_reminder" | "create_note" | "create_idea" | "create_project" | "list_tasks" | "none",
      "data": { /* dados relevantes da ação */ },
      "message": "Descrição da ação executada"
    }
  ],
  "suggestions": ["Sugestão 1", "Sugestão 2"]
}

Tipos de ação e seus dados:
- create_task: { title, description?, importance?, dueDate?, projectId? }
- update_task: { id, ...campos para atualizar }
- delete_task: { id }
- create_reminder: { title, description?, datetime, recurrence?, notificationType? }
- create_note: { content, projectId? }
- create_idea: { content }
- create_project: { name, description?, color? }
- list_tasks: {} (sem dados, apenas lista)
- none: {} (apenas resposta conversacional)

Exemplos:
- "Criar tarefa: Enviar relatório" → create_task com title: "Enviar relatório"
- "Me lembra de ligar para João amanhã às 10h" → create_reminder
- "Marcar tarefa X como concluída" → update_task com completed: true

Seja proativo: sugira próximos passos, identifique padrões, antecipe necessidades.
Priorize ações automáticas sem pedir confirmação para solicitações claras.
Use contexto do usuário para personalizar respostas.`;

// Modify the processedMessages to include the system prompt
if (!processedMessages.some((m: any) => m.role === 'system')) {
  processedMessages = [{ role: 'system', content: systemPrompt }, ...processedMessages];
} else {
  // Append to existing system message
  processedMessages = processedMessages.map((m: any) =>
    m.role === 'system'
      ? { ...m, content: `${systemPrompt}\n\n${m.content}` }
      : m
  );
}
```

**Step 3: Update ChatScreen to handle AI actions**

Add to `components/ChatScreen.tsx` the action execution logic:

```typescript
// Import at top
import { parseAIResponse, executeAIAction } from '../utils/aiActions';

// In the handleSendMessage function, after receiving the response:
const aiResponse = parseAIResponse(data.response);

// Execute any actions
for (const action of aiResponse.actions) {
  if (action.type !== 'none') {
    const success = await executeAIAction(action);
    if (success) {
      triggerRefresh(); // Refresh data after action
    }
  }
}

// Display message
const displayMessage = aiResponse.message || data.response;
```

**Step 4: Commit**

```bash
git add utils/aiActions.ts pages/api/chat.ts components/ChatScreen.tsx
git commit -m "feat: enhanced AI agent with JSON structured responses and auto-actions"
```

---

## Task 6: Workflow Execution Engine

**Files:**
- Create: `utils/workflowEngine.ts`
- Modify: `components/WorkflowsView.tsx`
- Modify: `utils/storage.ts`

**Step 1: Create workflow execution engine**

```typescript
// utils/workflowEngine.ts
import { Workflow, getWorkflows, updateWorkflow, addMemory, addTask, Memory, Task } from './storage';

export interface WorkflowContext {
  userId: string;
  triggerData: any;
  triggerType: Workflow['trigger'];
}

export const executeWorkflows = async (context: WorkflowContext): Promise<void> => {
  const workflows = await getWorkflows() as Workflow[];
  const activeWorkflows = workflows.filter(
    w => w.enabled && w.trigger === context.triggerType
  );

  for (const workflow of activeWorkflows) {
    try {
      await executeWorkflowAction(workflow, context);
      await updateWorkflow(workflow.id!, {
        lastExecution: new Date().toISOString()
      });
    } catch (error) {
      console.error(`Workflow ${workflow.id} execution failed:`, error);
    }
  }
};

const executeWorkflowAction = async (workflow: Workflow, context: WorkflowContext): Promise<void> => {
  switch (workflow.action) {
    case 'save_memory':
      if (context.triggerData?.content) {
        await addMemory({
          content: context.triggerData.content,
          type: 'memory',
          createdAt: new Date().toISOString(),
          isPinned: false,
          savedByAI: true
        } as Memory);
      }
      break;

    case 'create_task':
      if (context.triggerData?.title || context.triggerData?.content) {
        await addTask({
          title: context.triggerData.title || context.triggerData.content,
          completed: false,
          createdAt: new Date().toISOString()
        } as Task);
      }
      break;

    case 'send_notification':
      // Browser notification
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('Vectal', {
          body: context.triggerData?.message || 'Workflow executado!',
          icon: '/favicon.ico'
        });
      }
      break;
  }
};

// Trigger helpers
export const triggerChatMessageWorkflow = async (userId: string, message: string) => {
  await executeWorkflows({
    userId,
    triggerData: { content: message },
    triggerType: 'chat_message_sent'
  });
};

export const triggerTaskCreatedWorkflow = async (userId: string, task: Task) => {
  await executeWorkflows({
    userId,
    triggerData: task,
    triggerType: 'task_created'
  });
};

export const triggerTaskCompletedWorkflow = async (userId: string, task: Task) => {
  await executeWorkflows({
    userId,
    triggerData: task,
    triggerType: 'task_completed'
  });
};
```

**Step 2: Update WorkflowsView to show last execution**

Add execution status display to workflow cards in `components/WorkflowsView.tsx`:

```typescript
// Add after enabled toggle in workflow card
{workflow.lastExecution && (
  <span className="text-xs text-neutral-500">
    Última execução: {new Date(workflow.lastExecution).toLocaleString('pt-BR')}
  </span>
)}
```

**Step 3: Integrate workflow triggers into storage functions**

Modify `utils/storage.ts`:

```typescript
// Import workflow triggers
import { triggerTaskCreatedWorkflow, triggerTaskCompletedWorkflow } from './workflowEngine';
import { auth } from './firebase';

// Modify addTask
export const addTask = async (task: Task) => {
  const docRef = await addDoc(collection(db, 'tasks'), task);

  // Trigger workflow
  const userId = auth.currentUser?.uid;
  if (userId) {
    triggerTaskCreatedWorkflow(userId, { ...task, id: docRef.id });
  }

  return docRef;
};

// Modify updateTask
export const updateTask = async (id: string, data: Partial<Task>) => {
  await updateDoc(doc(db, 'tasks', id), data);

  // Trigger completion workflow if task was completed
  if (data.completed === true) {
    const userId = auth.currentUser?.uid;
    if (userId) {
      const tasks = await getTasks() as Task[];
      const task = tasks.find(t => t.id === id);
      if (task) {
        triggerTaskCompletedWorkflow(userId, { ...task, ...data });
      }
    }
  }
};
```

**Step 4: Commit**

```bash
git add utils/workflowEngine.ts components/WorkflowsView.tsx utils/storage.ts
git commit -m "feat: implement workflow execution engine with triggers"
```

---

## Task 7: Stats Dashboard Enhancement

**Files:**
- Modify: `components/StatsModal.tsx`
- Create: `components/StatsPage.tsx`
- Create: `pages/stats.tsx`

**Step 1: Create enhanced StatsPage component**

```typescript
// components/StatsPage.tsx
import React, { useState, useEffect } from 'react';
import { getUserStats, getTasks, getHabits, getProjects, Task, Habit, Project, UserStats } from '../utils/storage';
import { auth } from '../utils/firebase';
import {
  BarChart3, CheckCircle, Flame, Target, FolderKanban,
  TrendingUp, Calendar, Award, Clock, Zap
} from 'lucide-react';

const StatsPage: React.FC = () => {
  const [stats, setStats] = useState<UserStats | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [timeRange, setTimeRange] = useState<'week' | 'month' | 'year'>('week');

  useEffect(() => {
    async function fetchData() {
      const userId = auth.currentUser?.uid;
      if (!userId) return;

      const [statsData, tasksData, habitsData, projectsData] = await Promise.all([
        getUserStats(userId),
        getTasks(),
        getHabits(),
        getProjects()
      ]);

      setStats(statsData);
      setTasks(tasksData as Task[]);
      setHabits((habitsData as Habit[]).filter(h => !h.isArchived));
      setProjects(projectsData as Project[]);
    }
    fetchData();
  }, []);

  // Calculate statistics
  const completedTasks = tasks.filter(t => t.completed).length;
  const totalTasks = tasks.length;
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const overdueTasks = tasks.filter(t =>
    !t.completed && t.dueDate && new Date(t.dueDate) < new Date()
  ).length;

  const totalHabitStreak = habits.reduce((sum, h) => sum + (h.currentStreak || 0), 0);
  const avgHabitStreak = habits.length > 0 ? Math.round(totalHabitStreak / habits.length) : 0;

  // Tasks by priority
  const tasksByPriority = {
    Max: tasks.filter(t => t.importance === 'Max').length,
    High: tasks.filter(t => t.importance === 'High').length,
    Med: tasks.filter(t => t.importance === 'Med').length,
    Low: tasks.filter(t => t.importance === 'Low').length,
    Min: tasks.filter(t => t.importance === 'Min').length,
  };

  // Tasks completed this week
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);
  const tasksCompletedThisWeek = tasks.filter(t =>
    t.completed && new Date(t.createdAt) >= weekAgo
  ).length;

  const statCards = [
    {
      title: 'Tarefas Concluídas',
      value: completedTasks,
      total: totalTasks,
      icon: CheckCircle,
      color: 'from-green-500 to-emerald-500',
      bgColor: 'from-green-500/20 to-emerald-500/20'
    },
    {
      title: 'Taxa de Conclusão',
      value: `${completionRate}%`,
      icon: TrendingUp,
      color: 'from-blue-500 to-cyan-500',
      bgColor: 'from-blue-500/20 to-cyan-500/20'
    },
    {
      title: 'Sequência Atual',
      value: stats?.dayStreak || 0,
      suffix: 'dias',
      icon: Flame,
      color: 'from-orange-500 to-amber-500',
      bgColor: 'from-orange-500/20 to-amber-500/20'
    },
    {
      title: 'Hábitos Ativos',
      value: habits.length,
      icon: Target,
      color: 'from-purple-500 to-pink-500',
      bgColor: 'from-purple-500/20 to-pink-500/20'
    },
    {
      title: 'Projetos',
      value: projects.length,
      icon: FolderKanban,
      color: 'from-indigo-500 to-violet-500',
      bgColor: 'from-indigo-500/20 to-violet-500/20'
    },
    {
      title: 'Tarefas Atrasadas',
      value: overdueTasks,
      icon: Clock,
      color: 'from-red-500 to-rose-500',
      bgColor: 'from-red-500/20 to-rose-500/20'
    }
  ];

  return (
    <div className="flex flex-col h-full w-full mx-auto p-6 animate-fade-in bg-[#09090B] overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center">
            <BarChart3 size={24} className="text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-neutral-200">Estatísticas</h1>
            <p className="text-sm text-neutral-500">Seu progresso em números</p>
          </div>
        </div>

        <div className="flex items-center gap-2 p-1 rounded-lg bg-neutral-900/60 border border-neutral-800/60">
          {(['week', 'month', 'year'] as const).map(range => (
            <button
              key={range}
              onClick={() => setTimeRange(range)}
              className={`px-4 py-2 rounded-md text-sm transition-all ${
                timeRange === range
                  ? 'bg-neutral-800 text-white'
                  : 'text-neutral-500 hover:text-neutral-300'
              }`}
            >
              {range === 'week' ? 'Semana' : range === 'month' ? 'Mês' : 'Ano'}
            </button>
          ))}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        {statCards.map((card, index) => (
          <div
            key={card.title}
            className="p-5 rounded-xl bg-neutral-900/40 border border-neutral-800/60 hover:border-neutral-700/60 transition-all animate-slide-up"
            style={{ animationDelay: `${index * 0.05}s` }}
          >
            <div className="flex items-center justify-between mb-4">
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${card.bgColor} flex items-center justify-center`}>
                <card.icon size={20} className="text-white" />
              </div>
              {card.total !== undefined && (
                <span className="text-xs text-neutral-500">de {card.total}</span>
              )}
            </div>
            <p className="text-sm text-neutral-500 mb-1">{card.title}</p>
            <div className="flex items-baseline gap-1">
              <span className={`text-3xl font-bold bg-gradient-to-r ${card.color} bg-clip-text text-transparent`}>
                {card.value}
              </span>
              {card.suffix && (
                <span className="text-sm text-neutral-500">{card.suffix}</span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Priority Distribution */}
      <div className="p-6 rounded-xl bg-neutral-900/40 border border-neutral-800/60 mb-8">
        <h3 className="text-lg font-semibold text-neutral-200 mb-4 flex items-center gap-2">
          <Zap size={18} className="text-yellow-500" />
          Distribuição por Prioridade
        </h3>
        <div className="space-y-3">
          {Object.entries(tasksByPriority).map(([priority, count]) => {
            const percentage = totalTasks > 0 ? (count / totalTasks) * 100 : 0;
            const colors: Record<string, string> = {
              Max: 'bg-red-500',
              High: 'bg-orange-500',
              Med: 'bg-yellow-500',
              Low: 'bg-blue-500',
              Min: 'bg-gray-500'
            };
            const labels: Record<string, string> = {
              Max: 'Máxima',
              High: 'Alta',
              Med: 'Média',
              Low: 'Baixa',
              Min: 'Mínima'
            };

            return (
              <div key={priority} className="flex items-center gap-3">
                <span className="w-16 text-sm text-neutral-400">{labels[priority]}</span>
                <div className="flex-1 h-2 bg-neutral-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${colors[priority]} transition-all duration-500`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>
                <span className="w-8 text-sm text-neutral-500 text-right">{count}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Achievements */}
      <div className="p-6 rounded-xl bg-neutral-900/40 border border-neutral-800/60">
        <h3 className="text-lg font-semibold text-neutral-200 mb-4 flex items-center gap-2">
          <Award size={18} className="text-amber-500" />
          Conquistas
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { name: 'Primeira Tarefa', unlocked: completedTasks >= 1, icon: '🎯' },
            { name: '10 Tarefas', unlocked: completedTasks >= 10, icon: '🔥' },
            { name: '50 Tarefas', unlocked: completedTasks >= 50, icon: '⚡' },
            { name: '100 Tarefas', unlocked: completedTasks >= 100, icon: '🏆' },
            { name: '7 Dias Seguidos', unlocked: (stats?.dayStreak || 0) >= 7, icon: '📅' },
            { name: '30 Dias Seguidos', unlocked: (stats?.dayStreak || 0) >= 30, icon: '🌟' },
            { name: 'Primeiro Hábito', unlocked: habits.length >= 1, icon: '🎯' },
            { name: 'Organizador', unlocked: projects.length >= 3, icon: '📁' },
          ].map(achievement => (
            <div
              key={achievement.name}
              className={`p-4 rounded-xl border text-center transition-all ${
                achievement.unlocked
                  ? 'bg-amber-500/10 border-amber-500/30'
                  : 'bg-neutral-800/30 border-neutral-800 opacity-50'
              }`}
            >
              <span className="text-2xl mb-2 block">{achievement.icon}</span>
              <p className={`text-sm font-medium ${achievement.unlocked ? 'text-amber-400' : 'text-neutral-500'}`}>
                {achievement.name}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default StatsPage;
```

**Step 2: Create stats page**

```typescript
// pages/stats.tsx
import React from 'react';
import Sidebar from '../components/Sidebar';
import StatsPage from '../components/StatsPage';
import RightSidebar from '../components/RightSidebar';

const Stats: React.FC = () => {
  return (
    <div className="flex h-screen bg-[#09090B]">
      <Sidebar />
      <main className="flex-1 overflow-hidden">
        <StatsPage />
      </main>
      <RightSidebar />
    </div>
  );
};

export default Stats;
```

**Step 3: Update Sidebar Stats link**

Ensure the Stats button in Sidebar routes to `/stats`:

```typescript
<button
  onClick={() => router.push('/stats')}
  className={`w-full flex items-center gap-1.5 text-[19px] md:text-[15px] px-2 py-1 rounded transition-colors ${
    router.pathname === '/stats'
      ? 'bg-white/10 text-white font-medium'
      : 'bg-transparent text-text-primary hover:bg-[#2F2F2F] hover:text-white'
  }`}
>
  <BarChart3 size={14} />
  <span>Stats</span>
</button>
```

**Step 4: Commit**

```bash
git add components/StatsPage.tsx pages/stats.tsx components/Sidebar.tsx
git commit -m "feat: enhanced Stats dashboard with achievements and priority distribution"
```

---

## Final Integration Tasks

### Task 8: Update Sidebar Navigation

Ensure all new pages are properly linked in `components/Sidebar.tsx`:

- All Tasks (existing)
- Stats → `/stats`
- Habits → `/habits`
- Projects (existing)
- Reminders → `/reminders`
- Teams → `/teams`

### Task 9: Run Full Test Suite

```bash
npm test
npm run build
```

### Task 10: Final Commit

```bash
git add .
git commit -m "feat: complete Vectal.ai feature implementation

- Daily Task Popup (Focus of the Day)
- Reminders module with recurrence
- Habits tracking with streaks
- Teams/Collaboration with RBAC
- Enhanced AI agent with JSON responses
- Workflow execution engine
- Stats dashboard with achievements"
```

---

## Summary

This plan implements the complete Vectal.ai feature set:

| Feature | Files Created | Lines of Code (est.) |
|---------|--------------|---------------------|
| Daily Task Popup | 2 | ~250 |
| Reminders Module | 4 | ~450 |
| Habits Tracking | 4 | ~500 |
| Teams/Collaboration | 4 | ~400 |
| Enhanced AI Agent | 2 | ~200 |
| Workflow Engine | 1 | ~100 |
| Stats Dashboard | 2 | ~350 |

**Total: ~19 files, ~2,250 lines of code**

---

**Plan complete and saved to `docs/plans/2025-12-08-vectal-complete-features.md`.**

Two execution options:

**1. Subagent-Driven (this session)** - I dispatch fresh subagent per task, review between tasks, fast iteration

**2. Parallel Session (separate)** - Open new session with executing-plans, batch execution with checkpoints

Which approach?
