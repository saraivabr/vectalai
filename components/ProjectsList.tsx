import React, { useState, useEffect } from 'react';
import { Project, getProjects, addProject, updateProject, deleteProject, Task, getTasks } from '../utils/storage';
import Card from './UI/Card';
import Button from './UI/Button';
import { useRefresh } from '../contexts/RefreshContext';
import { FolderPlus, Trash2, Edit, Plus, X, Check } from 'lucide-react';

const colorOptions = [
  { name: 'Roxo', value: '#A855F7' },
  { name: 'Azul', value: '#3B82F6' },
  { name: 'Ciano', value: '#06B6D4' },
  { name: 'Verde', value: '#22C55E' },
  { name: 'Amarelo', value: '#F59E0B' },
  { name: 'Rosa', value: '#EC4899' },
  { name: 'Vermelho', value: '#EF4444' },
];

interface ProjectCreationCardProps {
  onClose: () => void;
  onProjectCreated: () => void;
}

const ProjectCreationCard: React.FC<ProjectCreationCardProps> = ({ onClose, onProjectCreated }) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState('#A855F7');
  const [context, setContext] = useState('');

  const handleCreate = async () => {
    if (!name.trim()) return;
    const newProject: Omit<Project, 'id'> = {
      name: name.trim(),
      description: description.trim(),
      createdAt: new Date().toISOString(),
      context: context.trim(),
      excludeUserContext: false,
      color,
    };
    await addProject(newProject as Project);
    onProjectCreated();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center modal-backdrop animate-fade-in">
      <Card variant="glass" className="w-full max-w-lg p-6 animate-scale-in border border-white/10">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold gradient-text">Novo Projeto</h2>
          <button onClick={onClose} className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-all">
            <X size={20} />
          </button>
        </div>

        <div className="space-y-4">
          <input
            type="text"
            placeholder="Nome do projeto"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full p-4 rounded-xl bg-[#1F1F23] border border-white/10 text-white placeholder-gray-500 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all"
          />

          <textarea
            placeholder="Descrição (opcional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            className="w-full p-4 rounded-xl bg-[#1F1F23] border border-white/10 text-white placeholder-gray-500 focus:border-purple-500 transition-all resize-none"
          />

          <textarea
            placeholder="Contexto para IA (opcional)"
            value={context}
            onChange={(e) => setContext(e.target.value)}
            rows={2}
            className="w-full p-4 rounded-xl bg-[#1F1F23] border border-white/10 text-white placeholder-gray-500 focus:border-purple-500 transition-all resize-none"
          />

          <div>
            <p className="text-sm text-gray-400 mb-3">Cor do projeto</p>
            <div className="flex gap-2">
              {colorOptions.map((option) => (
                <button
                  key={option.value}
                  onClick={() => setColor(option.value)}
                  className={`
                    w-10 h-10 rounded-xl transition-all duration-300
                    ${color === option.value ? 'ring-2 ring-white ring-offset-2 ring-offset-[#18181B] scale-110' : 'hover:scale-105'}
                  `}
                  style={{ backgroundColor: option.value }}
                >
                  {color === option.value && (
                    <Check size={16} className="text-white mx-auto" />
                  )}
                </button>
              ))}
            </div>
          </div>

          <Button onClick={handleCreate} variant="primary" className="w-full py-4" glow>
            Criar Projeto
          </Button>
        </div>
      </Card>
    </div>
  );
};

const ProjectsList: React.FC = () => {
  const [projects, setProjectsState] = useState<Project[]>([]);
  const [tasks, setTasksState] = useState<Task[]>([]);
  const [showCreationCard, setShowCreationCard] = useState(false);
  const { refreshKey, triggerRefresh } = useRefresh();

  useEffect(() => {
    async function fetchData() {
      const [projects, tasks] = await Promise.all([getProjects(), getTasks()]);
      setProjectsState((projects as Project[]).filter(p => p.id && p.name && p.createdAt));
      setTasksState(tasks as Task[]);
    }
    fetchData();
  }, [refreshKey]);

  const handleDeleteProject = async (id: string) => {
    const confirmDelete = window.confirm('Tem certeza que deseja excluir este projeto?');
    if (confirmDelete) {
      await deleteProject(id);
      triggerRefresh();
    }
  };

  const getProjectTasks = (projectId: string) => {
    return tasks.filter(t => t.projectId === projectId);
  };

  const getProjectProgress = (projectId: string) => {
    const projectTasks = getProjectTasks(projectId);
    if (projectTasks.length === 0) return 0;
    const completed = projectTasks.filter(t => t.completed).length;
    return Math.round((completed / projectTasks.length) * 100);
  };

  return (
    <div className="flex flex-col h-full w-full max-w-4xl mx-auto p-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold gradient-text">Projetos</h1>
          <p className="text-gray-400 mt-1">{projects.length} projetos</p>
        </div>
        <Button onClick={() => setShowCreationCard(true)} variant="primary" size="md">
          <Plus size={18} />
          <span>Novo Projeto</span>
        </Button>
      </div>

      {/* Projects Grid */}
      {projects.length === 0 ? (
        <div className="text-center py-16">
          <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-purple-500/20 to-blue-500/20 flex items-center justify-center">
            <FolderPlus className="w-10 h-10 text-gray-600" />
          </div>
          <p className="text-xl font-semibold text-gray-400 mb-2">Nenhum projeto ainda</p>
          <p className="text-gray-500">Crie seu primeiro projeto para organizar suas tarefas</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {projects.map((project, index) => {
            const projectTasks = getProjectTasks(project.id || '');
            const progress = getProjectProgress(project.id || '');

            return (
              <div
                key={project.id}
                className="group relative rounded-2xl bg-[#18181B] border border-white/5 hover:border-white/10 overflow-hidden transition-all duration-300 hover:-translate-y-1 animate-slide-up"
                style={{ animationDelay: `${index * 0.05}s` }}
              >
                {/* Color accent bar */}
                <div
                  className="h-1 w-full"
                  style={{ backgroundColor: project.color || '#A855F7' }}
                />

                <div className="p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center"
                        style={{ backgroundColor: `${project.color || '#A855F7'}20` }}
                      >
                        <svg
                          className="w-5 h-5"
                          style={{ color: project.color || '#A855F7' }}
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                        </svg>
                      </div>
                      <div>
                        <h3 className="font-semibold text-white">{project.name}</h3>
                        <p className="text-xs text-gray-500">{projectTasks.length} tarefas</p>
                      </div>
                    </div>

                    <button
                      onClick={() => handleDeleteProject(project.id || '')}
                      className="opacity-0 group-hover:opacity-100 p-2 rounded-lg text-gray-500 hover:text-red-400 hover:bg-red-500/10 transition-all"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                  {project.description && (
                    <p className="text-sm text-gray-400 mb-4 line-clamp-2">{project.description}</p>
                  )}

                  {/* Progress bar */}
                  <div className="mt-4">
                    <div className="flex justify-between text-xs text-gray-500 mb-2">
                      <span>Progresso</span>
                      <span>{progress}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-white/5 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${progress}%`,
                          background: `linear-gradient(90deg, ${project.color || '#A855F7'}, #3B82F6)`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showCreationCard && (
        <ProjectCreationCard
          onClose={() => setShowCreationCard(false)}
          onProjectCreated={() => triggerRefresh()}
        />
      )}
    </div>
  );
};

export default ProjectsList;
