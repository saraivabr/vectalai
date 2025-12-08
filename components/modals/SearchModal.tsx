import React, { useState, useEffect, useRef } from 'react';
import { X, Search, FileText, CheckSquare, Lightbulb, FolderOpen } from 'lucide-react';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SearchModal: React.FC<SearchModalProps> = ({ isOpen, onClose }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const mockResults = searchQuery.length > 0 ? [
    { type: 'tarefa', icon: CheckSquare, title: 'Implementar autenticação', category: 'Tarefas' },
    { type: 'nota', icon: FileText, title: 'Reunião com cliente', category: 'Notas' },
    { type: 'ideia', icon: Lightbulb, title: 'Nova funcionalidade', category: 'Ideias' },
    { type: 'projeto', icon: FolderOpen, title: 'Projeto Escreve.AI', category: 'Projetos' },
  ].filter(item =>
    item.title.toLowerCase().includes(searchQuery.toLowerCase())
  ) : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
      <div className="w-full max-w-2xl mx-4 rounded-2xl bg-neutral-900 border border-neutral-800 overflow-hidden">
        <div className="flex items-center gap-3 p-4 border-b border-neutral-800">
          <Search className="text-gray-400" size={20} />
          <input
            ref={inputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar tarefas, notas, ideias ou projetos..."
            className="flex-1 bg-transparent text-white placeholder-gray-500 outline-none text-sm"
          />
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-white transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto">
          {searchQuery.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <Search className="mx-auto mb-3 opacity-50" size={32} />
              <p className="text-sm">Digite para buscar...</p>
            </div>
          ) : mockResults.length > 0 ? (
            <div className="p-2">
              {mockResults.map((result, index) => {
                const Icon = result.icon;
                return (
                  <button
                    key={index}
                    className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-white/10 transition-colors text-left"
                  >
                    <div className="p-2 rounded-lg bg-purple-500/20">
                      <Icon className="text-purple-400" size={18} />
                    </div>
                    <div className="flex-1">
                      <p className="text-white text-sm font-medium">{result.title}</p>
                      <p className="text-gray-500 text-xs">{result.category}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="p-8 text-center text-gray-500">
              <p className="text-sm">Nenhum resultado encontrado</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SearchModal;
