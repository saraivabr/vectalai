import React, { useState, useEffect } from 'react';
import { Task, Project, getProjects, addTask } from '../utils/storage';
import { X } from 'lucide-react';

interface TaskModalProps {
  onClose: () => void;
  onTaskCreated: () => void;
}

const TaskModal: React.FC<TaskModalProps> = ({ onClose, onTaskCreated }) => {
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 animate-fade-in" onClick={onClose}>
      <div
        className="w-full max-w-md bg-[#0A0A0A] border border-white/[0.08] rounded-lg shadow-xl animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.06]">
          <h2 className="text-sm font-medium text-white/90">Nova Tarefa</h2>
          <button
            onClick={onClose}
            className="text-white/40 hover:text-white/80 transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-4 space-y-3">
          <input
            type="text"
            placeholder="Título da tarefa"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            autoFocus
            className="w-full px-3 py-2 bg-transparent border border-white/[0.08] rounded text-sm text-white/90 placeholder-white/30 focus:border-white/20 focus:outline-none transition-colors"
          />

          <div className="grid grid-cols-2 gap-3">
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="px-3 py-2 bg-transparent border border-white/[0.08] rounded text-sm text-white/70 focus:border-white/20 focus:outline-none transition-colors"
            />
            <select
              value={importance || ''}
              onChange={(e) => setImportance(e.target.value as Task['importance'])}
              className="px-3 py-2 bg-transparent border border-white/[0.08] rounded text-sm text-white/70 focus:border-white/20 focus:outline-none transition-colors"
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
            placeholder="Descrição"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            className="w-full px-3 py-2 bg-transparent border border-white/[0.08] rounded text-sm text-white/90 placeholder-white/30 focus:border-white/20 focus:outline-none transition-colors resize-none"
          />

          <select
            value={selectedProjectId || ''}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="w-full px-3 py-2 bg-transparent border border-white/[0.08] rounded text-sm text-white/70 focus:border-white/20 focus:outline-none transition-colors"
          >
            <option value="">Projeto</option>
            {projects.map(project => (
              <option key={project.id} value={project.id}>{project.name}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 px-4 py-3 border-t border-white/[0.06]">
          <button
            onClick={onClose}
            className="px-3 py-1.5 text-sm text-white/60 hover:text-white/90 transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={handleCreate}
            disabled={!title.trim()}
            className="ml-auto px-4 py-1.5 bg-white text-black text-sm font-medium rounded hover:bg-white/90 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Criar
          </button>
        </div>
      </div>
    </div>
  );
};

export default TaskModal;
