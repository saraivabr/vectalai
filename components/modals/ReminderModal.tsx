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
