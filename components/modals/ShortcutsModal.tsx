import React from 'react';
import { X, Keyboard } from 'lucide-react';

interface ShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ShortcutItem {
  keys: string[];
  description: string;
  category: string;
}

const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const shortcuts: ShortcutItem[] = [
    { keys: ['Ctrl', 'N'], description: 'Nova tarefa', category: 'Tarefas' },
    { keys: ['Ctrl', 'K'], description: 'Buscar', category: 'Navegação' },
    { keys: ['Ctrl', 'Enter'], description: 'Enviar mensagem', category: 'Chat' },
    { keys: ['Esc'], description: 'Fechar modal', category: 'Navegação' },
    { keys: ['Ctrl', 'B'], description: 'Alternar barra lateral', category: 'Navegação' },
    { keys: ['Ctrl', 'P'], description: 'Novo projeto', category: 'Projetos' },
    { keys: ['Ctrl', 'I'], description: 'Nova ideia', category: 'Ideias' },
    { keys: ['Ctrl', 'M'], description: 'Nova nota', category: 'Notas' },
  ];

  const categories = Array.from(new Set(shortcuts.map(s => s.category)));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
      <div className="w-full max-w-2xl mx-4 rounded-2xl bg-neutral-900 border border-neutral-800 overflow-hidden">
        <div className="flex items-center justify-between p-6 border-b border-neutral-800">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-purple-500/20">
              <Keyboard className="text-purple-400" size={20} />
            </div>
            <h2 className="text-xl font-semibold text-white">Atalhos do Teclado</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-white transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-6 max-h-96 overflow-y-auto">
          {categories.map((category) => (
            <div key={category} className="mb-6 last:mb-0">
              <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3">
                {category}
              </h3>
              <div className="space-y-2">
                {shortcuts
                  .filter(s => s.category === category)
                  .map((shortcut, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-3 rounded-lg bg-neutral-800/50 hover:bg-neutral-800 transition-colors"
                    >
                      <span className="text-white text-sm">{shortcut.description}</span>
                      <div className="flex items-center gap-1">
                        {shortcut.keys.map((key, keyIndex) => (
                          <React.Fragment key={keyIndex}>
                            <kbd className="px-3 py-1.5 text-xs font-semibold text-gray-300 bg-neutral-700 border border-neutral-600 rounded-lg shadow-sm">
                              {key}
                            </kbd>
                            {keyIndex < shortcut.keys.length - 1 && (
                              <span className="text-gray-500 text-xs mx-1">+</span>
                            )}
                          </React.Fragment>
                        ))}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          ))}
        </div>

        <div className="p-4 bg-neutral-800/50 border-t border-neutral-800">
          <p className="text-xs text-gray-500 text-center">
            Pressione <kbd className="px-2 py-1 text-xs font-semibold text-gray-300 bg-neutral-700 border border-neutral-600 rounded">?</kbd> para abrir este painel
          </p>
        </div>
      </div>
    </div>
  );
};

export default ShortcutsModal;
