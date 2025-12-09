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
    <div className="flex flex-col h-full w-full mx-auto p-8 animate-fade-in bg-[#09090B]">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-medium text-white/90 mb-1">Lembretes</h1>
          <p className="text-sm text-white/40">{pendingReminders.length} pendentes</p>
        </div>

        <button
          onClick={() => { setEditingReminder(undefined); setShowModal(true); }}
          className="px-4 py-2 rounded-lg bg-white/5 text-white/70 hover:bg-white/10 hover:text-white transition-all border border-white/10"
        >
          <Plus size={18} />
        </button>
      </div>

      {/* Reminders List */}
      <div className="flex-1 overflow-y-auto space-y-2">
        {reminders.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-16 h-16 mx-auto mb-4 rounded-xl bg-white/5 flex items-center justify-center">
              <Bell className="w-8 h-8 text-white/20" />
            </div>
            <p className="text-lg font-light text-white/40 mb-1">Nenhum lembrete</p>
            <p className="text-sm text-white/25">Crie lembretes para não esquecer de nada</p>
          </div>
        ) : (
          <>
            {/* Pending Reminders */}
            {pendingReminders.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-xs font-light text-white/30 px-2 mb-3 uppercase tracking-wider">Pendentes</h3>
                {pendingReminders.map(reminder => {
                  const linkedTask = getLinkedTask(reminder.linkedTaskId);
                  const linkedProject = getLinkedProject(reminder.linkedProjectId);
                  const overdue = isOverdue(reminder.datetime, reminder.status);

                  return (
                    <div
                      key={reminder.id}
                      className={`group p-4 rounded-lg border transition-all ${
                        overdue
                          ? 'bg-red-500/5 border-red-500/20'
                          : 'bg-white/[0.02] border-white/5 hover:bg-white/[0.04] hover:border-white/10'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                          overdue ? 'bg-red-500/10' : 'bg-amber-500/10'
                        }`}>
                          <Bell size={16} className={overdue ? 'text-red-400/70' : 'text-amber-400/70'} />
                        </div>

                        <div className="flex-1 min-w-0">
                          <h4 className="font-light text-white/80">{reminder.title}</h4>
                          {reminder.description && (
                            <p className="text-sm text-white/40 mt-1 font-light">{reminder.description}</p>
                          )}

                          <div className="flex items-center gap-2 mt-2 flex-wrap">
                            <span className={`flex items-center gap-1 text-xs font-light ${
                              overdue ? 'text-red-400/70' : 'text-white/30'
                            }`}>
                              <Calendar size={11} />
                              {formatDateTime(reminder.datetime)}
                              {overdue && ' (Atrasado)'}
                            </span>

                            {reminder.recurrence !== 'none' && (
                              <span className="flex items-center gap-1 text-xs text-blue-400/70 font-light">
                                <RefreshCw size={11} />
                                {reminder.recurrence === 'daily' ? 'Diário' :
                                 reminder.recurrence === 'weekly' ? 'Semanal' :
                                 reminder.recurrence === 'monthly' ? 'Mensal' : 'Anual'}
                              </span>
                            )}

                            {linkedTask && (
                              <span className="flex items-center gap-1 text-xs text-purple-400/70 font-light">
                                <Link2 size={11} />
                                {linkedTask.title}
                              </span>
                            )}

                            {linkedProject && (
                              <span className="text-xs font-light" style={{ color: linkedProject.color || '#888', opacity: 0.7 }}>
                                {linkedProject.name}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          {/* Snooze Dropdown */}
                          <div className="relative group/snooze">
                            <button
                              className="p-1.5 rounded text-blue-400/70 hover:bg-blue-500/5 transition-all"
                              title="Adiar"
                            >
                              <Clock size={14} />
                            </button>
                            <div className="absolute right-0 top-full mt-1 bg-[#18181B] border border-white/10 rounded-lg shadow-xl opacity-0 invisible group-hover/snooze:opacity-100 group-hover/snooze:visible transition-all z-10 min-w-[130px]">
                              <button
                                onClick={() => handleSnooze(reminder.id!, 5)}
                                className="w-full px-3 py-2 text-left text-xs text-white/60 hover:bg-white/5 transition-all first:rounded-t-lg font-light"
                              >
                                5 minutos
                              </button>
                              <button
                                onClick={() => handleSnooze(reminder.id!, 10)}
                                className="w-full px-3 py-2 text-left text-xs text-white/60 hover:bg-white/5 transition-all font-light"
                              >
                                10 minutos
                              </button>
                              <button
                                onClick={() => handleSnooze(reminder.id!, 30)}
                                className="w-full px-3 py-2 text-left text-xs text-white/60 hover:bg-white/5 transition-all font-light"
                              >
                                30 minutos
                              </button>
                              <button
                                onClick={() => handleSnooze(reminder.id!, 60)}
                                className="w-full px-3 py-2 text-left text-xs text-white/60 hover:bg-white/5 transition-all last:rounded-b-lg font-light"
                              >
                                1 hora
                              </button>
                            </div>
                          </div>

                          <button
                            onClick={() => handleDismiss(reminder.id!)}
                            className="p-1.5 rounded text-green-400/70 hover:bg-green-500/5 transition-all"
                            title="Marcar como concluído"
                          >
                            <CheckCircle size={14} />
                          </button>
                          <button
                            onClick={() => { setEditingReminder(reminder); setShowModal(true); }}
                            className="p-1.5 rounded text-white/30 hover:text-white/70 hover:bg-white/5 transition-all"
                          >
                            <Edit size={14} />
                          </button>
                          <button
                            onClick={() => handleDelete(reminder.id!)}
                            className="p-1.5 rounded text-white/30 hover:text-red-400/70 hover:bg-red-500/5 transition-all"
                          >
                            <Trash2 size={14} />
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
              <div className="space-y-2 mt-8">
                <h3 className="text-xs font-light text-white/20 px-2 mb-3 uppercase tracking-wider">Concluídos</h3>
                {dismissedReminders.slice(0, 5).map(reminder => (
                  <div
                    key={reminder.id}
                    className="group p-3 rounded-lg bg-white/[0.01] border border-white/5"
                  >
                    <div className="flex items-center gap-3">
                      <CheckCircle size={16} className="text-green-500/50" />
                      <span className="flex-1 text-white/30 line-through text-sm font-light">{reminder.title}</span>
                      <button
                        onClick={() => handleDelete(reminder.id!)}
                        className="p-1.5 rounded text-white/20 hover:text-red-400/50 opacity-0 group-hover:opacity-100 transition-all"
                      >
                        <Trash2 size={13} />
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
