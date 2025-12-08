import React, { useState, useEffect } from 'react';
import { Idea, getIdeas, addIdea, updateIdea, deleteIdea, addNote, addProject } from '../utils/storage';
import Card from './UI/Card';
import Button from './UI/Button';
import { useRefresh } from '../contexts/RefreshContext';
import { Plus, Copy, Trash2, Pencil, FileText, FolderPlus, Lightbulb, X, Sparkles } from 'lucide-react';

interface IdeaEditCardProps {
  onClose: () => void;
  onIdeaUpdated: () => void;
  idea: Idea;
}

const IdeaEditCard: React.FC<IdeaEditCardProps> = ({ onClose, onIdeaUpdated, idea }) => {
  const [content, setContent] = useState(idea.content);

  const handleUpdate = async () => {
    if (!content.trim() || !idea.id) return;
    await updateIdea(idea.id, { content: content.trim() });
    onIdeaUpdated();
    onClose();
  };

  const handleDelete = async () => {
    const confirmDelete = window.confirm('Tem certeza que deseja excluir esta ideia?');
    if (confirmDelete && idea.id) {
      await deleteIdea(idea.id);
      onIdeaUpdated();
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center modal-backdrop animate-fade-in">
      <Card variant="glass" className="w-full max-w-lg p-6 animate-scale-in border border-white/10">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold gradient-text">Editar Ideia</h2>
          <button onClick={onClose} className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-all">
            <X size={20} />
          </button>
        </div>

        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Conteúdo da ideia..."
          rows={5}
          className="w-full p-4 rounded-xl bg-[#1F1F23] border border-white/10 text-white placeholder-gray-500 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all resize-none mb-4"
        />

        <div className="flex justify-between">
          <Button onClick={handleDelete} variant="ghost" className="text-red-400 hover:bg-red-500/10">
            <Trash2 size={18} />
            <span>Excluir</span>
          </Button>
          <div className="flex gap-2">
            <Button onClick={onClose} variant="secondary">Cancelar</Button>
            <Button onClick={handleUpdate} variant="primary" glow>Salvar</Button>
          </div>
        </div>
      </Card>
    </div>
  );
};

const IdeasList: React.FC = () => {
  const [ideas, setIdeasState] = useState<Idea[]>([]);
  const [inputContent, setInputContent] = useState('');
  const [editingIdea, setEditingIdea] = useState<Idea | null>(null);
  const { refreshKey, triggerRefresh } = useRefresh();

  useEffect(() => {
    (async () => {
      const ideas = await getIdeas();
      setIdeasState((ideas as Idea[]).filter(i => i.id && i.content && i.createdAt));
    })();
  }, [refreshKey]);

  const handleAddIdea = async () => {
    if (!inputContent.trim()) return;
    await addIdea({ content: inputContent.trim(), createdAt: new Date().toISOString() });
    setInputContent('');
    triggerRefresh();
  };

  const handleDeleteIdea = async (id: string) => {
    const confirmDelete = window.confirm('Tem certeza que deseja excluir esta ideia?');
    if (confirmDelete) {
      await deleteIdea(id);
      triggerRefresh();
    }
  };

  const handleCopyIdea = (content: string) => {
    navigator.clipboard.writeText(content);
  };

  const handleConvertToNote = async (idea: Idea) => {
    await addNote({ content: idea.content, createdAt: new Date().toISOString() });
    if (idea.id) await deleteIdea(idea.id);
    triggerRefresh();
  };

  const handleConvertToProject = async (idea: Idea) => {
    await addProject({
      name: idea.content,
      description: '',
      createdAt: new Date().toISOString(),
      context: 'Convertido de ideia',
      excludeUserContext: false,
      color: '#A855F7',
    });
    if (idea.id) await deleteIdea(idea.id);
    triggerRefresh();
  };

  return (
    <div className="flex flex-col h-full w-full max-w-3xl mx-auto p-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold gradient-text">Ideias</h1>
          <p className="text-gray-400 mt-1">{ideas.length} ideias capturadas</p>
        </div>
      </div>

      {/* Add Idea Input */}
      <div className="mb-8">
        <div className="relative group">
          <div className="absolute -inset-0.5 bg-gradient-to-r from-purple-500 to-blue-500 rounded-2xl opacity-0 group-focus-within:opacity-50 blur transition-opacity"></div>
          <div className="relative flex items-center bg-[#18181B] rounded-xl border border-white/10 overflow-hidden">
            <div className="pl-4">
              <Sparkles size={20} className="text-purple-500" />
            </div>
            <input
              type="text"
              value={inputContent}
              onChange={(e) => setInputContent(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleAddIdea()}
              placeholder="Capture uma nova ideia..."
              className="flex-1 p-4 bg-transparent text-white placeholder-gray-500 focus:outline-none"
            />
            <button
              onClick={handleAddIdea}
              className="p-4 text-gray-500 hover:text-white hover:bg-white/5 transition-all"
            >
              <Plus size={20} />
            </button>
          </div>
        </div>
      </div>

      {/* Ideas List */}
      {ideas.length === 0 ? (
        <div className="text-center py-16">
          <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-purple-500/20 to-blue-500/20 flex items-center justify-center animate-float">
            <Lightbulb className="w-10 h-10 text-gray-600" />
          </div>
          <p className="text-xl font-semibold text-gray-400 mb-2">Sua caixa de ideias está vazia</p>
          <p className="text-gray-500">Capture sua primeira ideia acima</p>
        </div>
      ) : (
        <div className="space-y-3">
          {ideas.map((idea, index) => (
            <div
              key={idea.id}
              className="group flex items-start gap-4 p-4 rounded-xl bg-[#18181B] border border-white/5 hover:border-white/10 transition-all duration-300 hover:-translate-y-0.5 animate-slide-up"
              style={{ animationDelay: `${index * 0.05}s` }}
            >
              {/* Idea icon */}
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500/20 to-blue-500/20 flex items-center justify-center flex-shrink-0">
                <Lightbulb size={18} className="text-purple-400" />
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <p className="text-white">{idea.content}</p>
                <p className="text-xs text-gray-600 mt-2">
                  {new Date(idea.createdAt).toLocaleDateString('pt-BR', {
                    day: 'numeric',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </p>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={() => handleConvertToNote(idea)}
                  className="p-2 rounded-lg text-blue-400 hover:bg-blue-500/10 transition-all"
                  title="Converter para Nota"
                >
                  <FileText size={16} />
                </button>
                <button
                  onClick={() => handleConvertToProject(idea)}
                  className="p-2 rounded-lg text-green-400 hover:bg-green-500/10 transition-all"
                  title="Converter para Projeto"
                >
                  <FolderPlus size={16} />
                </button>
                <button
                  onClick={() => handleCopyIdea(idea.content)}
                  className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-all"
                  title="Copiar"
                >
                  <Copy size={16} />
                </button>
                <button
                  onClick={() => setEditingIdea(idea)}
                  className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-all"
                  title="Editar"
                >
                  <Pencil size={16} />
                </button>
                <button
                  onClick={() => idea.id && handleDeleteIdea(idea.id)}
                  className="p-2 rounded-lg text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition-all"
                  title="Excluir"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {editingIdea && (
        <IdeaEditCard
          onClose={() => setEditingIdea(null)}
          onIdeaUpdated={() => triggerRefresh()}
          idea={editingIdea}
        />
      )}
    </div>
  );
};

export default IdeasList;
