// components/modals/DailyTaskPopup.tsx
import React, { useState, useEffect } from 'react';
import { Task, Project, getProjects, updateTask, editComment, deleteComment } from '../../utils/storage';
import { X, CheckCircle, Edit, Clock, Bell, Users, MessageSquare, Calendar, Flag, ChevronRight, Trash2, Save } from 'lucide-react';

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
  const [isSavingComment, setIsSavingComment] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingCommentContent, setEditingCommentContent] = useState('');

  useEffect(() => {
    async function fetchProject() {
      if (task.projectId) {
        const projects = await getProjects() as Project[];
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

  const saveComment = async () => {
    if (!comment.trim()) return;

    setIsSavingComment(true);
    try {
      const newComment = {
        id: Date.now().toString(),
        content: comment.trim(),
        createdAt: new Date().toISOString()
      };

      const updatedComments = [...(task.comments || []), newComment];
      await updateTask(task.id, { comments: updatedComments });
      setComment('');
      // Refresh task to show new comment
      window.location.reload();
    } catch (error) {
      console.error('Error saving comment:', error);
    } finally {
      setIsSavingComment(false);
    }
  };

  const handleEditComment = (commentId: string, content: string) => {
    setEditingCommentId(commentId);
    setEditingCommentContent(content);
  };

  const handleSaveEditComment = async (commentId: string) => {
    if (!editingCommentContent.trim()) return;

    try {
      await editComment(task.id, commentId, editingCommentContent.trim());
      setEditingCommentId(null);
      setEditingCommentContent('');
      // Refresh task to show edited comment
      window.location.reload();
    } catch (error) {
      console.error('Error editing comment:', error);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!confirm('Tem certeza que deseja excluir este comentário?')) return;

    try {
      await deleteComment(task.id, commentId);
      // Refresh task to show updated comments
      window.location.reload();
    } catch (error) {
      console.error('Error deleting comment:', error);
    }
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
          <div className="space-y-3">
            <h4 className="text-sm font-medium text-neutral-400 flex items-center gap-2">
              <MessageSquare size={14} />
              Comentários {task.comments && task.comments.length > 0 && `(${task.comments.length})`}
            </h4>

            {/* Existing Comments */}
            {task.comments && task.comments.length > 0 && (
              <div className="space-y-2 max-h-40 overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-neutral-700 scrollbar-track-transparent">
                {task.comments.map((cmt) => (
                  <div
                    key={cmt.id}
                    className="p-3 rounded-lg bg-neutral-800/50 border border-neutral-700/50 group"
                  >
                    {editingCommentId === cmt.id ? (
                      <div className="space-y-2">
                        <textarea
                          value={editingCommentContent}
                          onChange={(e) => setEditingCommentContent(e.target.value)}
                          className="w-full p-2 rounded-lg bg-neutral-900 border border-neutral-700 text-neutral-200 text-sm resize-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all outline-none"
                          rows={2}
                        />
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleSaveEditComment(cmt.id)}
                            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-purple-500 text-white text-xs font-medium hover:bg-purple-600 transition-all"
                          >
                            <Save size={12} />
                            Salvar
                          </button>
                          <button
                            onClick={() => {
                              setEditingCommentId(null);
                              setEditingCommentContent('');
                            }}
                            className="px-3 py-1.5 rounded-lg bg-neutral-700 text-neutral-300 text-xs font-medium hover:bg-neutral-600 transition-all"
                          >
                            Cancelar
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm text-neutral-200 flex-1">{cmt.content}</p>
                          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={() => handleEditComment(cmt.id, cmt.content)}
                              className="p-1.5 rounded-md text-neutral-400 hover:text-purple-400 hover:bg-purple-500/10 transition-all"
                              title="Editar comentário"
                            >
                              <Edit size={14} />
                            </button>
                            <button
                              onClick={() => handleDeleteComment(cmt.id)}
                              className="p-1.5 rounded-md text-neutral-400 hover:text-red-400 hover:bg-red-500/10 transition-all"
                              title="Excluir comentário"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                        <p className="text-xs text-neutral-500 mt-1">
                          {new Date(cmt.createdAt).toLocaleDateString('pt-BR', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </p>
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* New Comment Input */}
            <div className="space-y-2">
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Adicione um comentário sobre o andamento..."
                className="w-full p-3 rounded-xl bg-neutral-800/50 border border-neutral-700/50 text-neutral-200 placeholder-neutral-500 text-sm resize-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all outline-none"
                rows={2}
              />
              {comment.trim() && (
                <button
                  onClick={saveComment}
                  disabled={isSavingComment}
                  className="px-4 py-2 rounded-lg bg-purple-500 text-white text-sm font-medium hover:bg-purple-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSavingComment ? 'Salvando...' : 'Adicionar Comentário'}
                </button>
              )}
            </div>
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
              disabled={!onEdit}
              className="flex items-center justify-center gap-2 p-3 rounded-xl bg-neutral-800 text-neutral-300 hover:bg-neutral-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Edit size={18} />
              <span className="text-sm">Editar</span>
            </button>
            <button
              onClick={onAddReminder}
              disabled={!onAddReminder}
              className="flex items-center justify-center gap-2 p-3 rounded-xl bg-neutral-800 text-neutral-300 hover:bg-neutral-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Bell size={18} />
              <span className="text-sm">Lembrete</span>
            </button>
            <button
              onClick={onDelegate}
              disabled={!onDelegate}
              className="flex items-center justify-center gap-2 p-3 rounded-xl bg-neutral-800 text-neutral-300 hover:bg-neutral-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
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
