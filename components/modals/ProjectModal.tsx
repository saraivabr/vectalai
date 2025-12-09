import React, { useState } from 'react';
import { Project, addProject } from '../../utils/storage';
import { X, Check } from 'lucide-react';

const colorOptions = [
  { name: 'Roxo', value: '#A855F7' },
  { name: 'Azul', value: '#3B82F6' },
  { name: 'Ciano', value: '#06B6D4' },
  { name: 'Verde', value: '#22C55E' },
  { name: 'Amarelo', value: '#F59E0B' },
  { name: 'Rosa', value: '#EC4899' },
  { name: 'Vermelho', value: '#EF4444' },
];

interface ProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onProjectCreated?: () => void;
}

const ProjectModal: React.FC<ProjectModalProps> = ({ isOpen, onClose, onProjectCreated }) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState('#A855F7');
  const [context, setContext] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleCreate = async () => {
    if (!name.trim() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const newProject: Omit<Project, 'id'> = {
        name: name.trim(),
        description: description.trim(),
        createdAt: new Date().toISOString(),
        context: context.trim(),
        excludeUserContext: false,
        color,
      };
      await addProject(newProject as Project);

      // Reset form
      setName('');
      setDescription('');
      setContext('');
      setColor('#A855F7');

      onProjectCreated?.();
      onClose();
    } catch (error) {
      console.error('Erro ao criar projeto:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey && name.trim()) {
      e.preventDefault();
      handleCreate();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-lg mx-4 p-6 bg-[#18181B] border border-white/10 rounded-2xl shadow-xl">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-white">Novo Projeto</h2>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-all"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-4">
          <input
            type="text"
            placeholder="Nome do projeto"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={handleKeyDown}
            autoFocus
            className="w-full p-4 rounded-xl bg-[#1F1F23] border border-white/10 text-white placeholder-gray-500 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all outline-none"
          />

          <textarea
            placeholder="Descrição (opcional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            className="w-full p-4 rounded-xl bg-[#1F1F23] border border-white/10 text-white placeholder-gray-500 focus:border-purple-500 transition-all resize-none outline-none"
          />

          <textarea
            placeholder="Contexto para IA (opcional)"
            value={context}
            onChange={(e) => setContext(e.target.value)}
            rows={2}
            className="w-full p-4 rounded-xl bg-[#1F1F23] border border-white/10 text-white placeholder-gray-500 focus:border-purple-500 transition-all resize-none outline-none"
          />

          <div>
            <p className="text-sm text-gray-400 mb-3">Cor do projeto</p>
            <div className="flex gap-2">
              {colorOptions.map((option) => (
                <button
                  key={option.value}
                  onClick={() => setColor(option.value)}
                  className={`w-10 h-10 rounded-xl transition-all duration-300 ${
                    color === option.value
                      ? 'ring-2 ring-white ring-offset-2 ring-offset-[#18181B] scale-110'
                      : 'hover:scale-105'
                  }`}
                  style={{ backgroundColor: option.value }}
                >
                  {color === option.value && (
                    <Check size={16} className="text-white mx-auto" />
                  )}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={handleCreate}
            disabled={!name.trim() || isSubmitting}
            className="w-full py-4 bg-gradient-to-r from-purple-500 to-blue-500 text-white font-semibold rounded-xl hover:opacity-90 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? 'Criando...' : 'Criar Projeto'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProjectModal;
