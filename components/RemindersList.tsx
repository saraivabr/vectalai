import React, { useState, useEffect } from 'react';
import { Reminder, Task, Project, getReminders, getTasks, getProjects, deleteReminder, updateReminder } from '../utils/storage';
import { useRefresh } from '../contexts/RefreshContext';
import ReminderModal from './modals/ReminderModal';
import { getReminderChecker } from '../utils/reminderChecker';
import { Bell, Plus, Trash2, Edit, Calendar, RefreshCw, Link2, CheckCircle, Clock } from 'lucide-react';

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

  const handleSnooze = async (id: string, minutes: number) => {
    const checker = getReminderChecker();
    await checker.snoozeReminder(id, minutes);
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
                          {/* Snooze Dropdown */}
                          <div className="relative group/snooze">
                            <button
                              className="p-2 rounded-lg text-blue-400 hover:bg-blue-500/10 transition-all"
                              title="Adiar"
                            >
                              <Clock size={16} />
                            </button>
                            <div className="absolute right-0 top-full mt-1 bg-neutral-900 border border-neutral-800 rounded-lg shadow-xl opacity-0 invisible group-hover/snooze:opacity-100 group-hover/snooze:visible transition-all z-10 min-w-[140px]">
                              <button
                                onClick={() => handleSnooze(reminder.id!, 5)}
                                className="w-full px-4 py-2 text-left text-sm text-neutral-300 hover:bg-neutral-800 transition-all first:rounded-t-lg"
                              >
                                5 minutos
                              </button>
                              <button
                                onClick={() => handleSnooze(reminder.id!, 10)}
                                className="w-full px-4 py-2 text-left text-sm text-neutral-300 hover:bg-neutral-800 transition-all"
                              >
                                10 minutos
                              </button>
                              <button
                                onClick={() => handleSnooze(reminder.id!, 30)}
                                className="w-full px-4 py-2 text-left text-sm text-neutral-300 hover:bg-neutral-800 transition-all"
                              >
                                30 minutos
                              </button>
                              <button
                                onClick={() => handleSnooze(reminder.id!, 60)}
                                className="w-full px-4 py-2 text-left text-sm text-neutral-300 hover:bg-neutral-800 transition-all last:rounded-b-lg"
                              >
                                1 hora
                              </button>
                            </div>
                          </div>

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
