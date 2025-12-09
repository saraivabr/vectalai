import React, { useState, useEffect } from 'react';
import { MODELS as AVAILABLE_MODELS } from '../utils/models';

interface Model {
  id: string;
  name: string;
  displayName: string;
  locked: boolean;
  tier: 'free' | 'pro' | 'ultra';
  provider: string;
  description: string;
}

// Map available models to selector format
const MODELS: Model[] = AVAILABLE_MODELS.map(model => ({
  id: model.id,
  name: model.name,
  displayName: model.displayName,
  locked: model.locked,
  tier: 'free' as const, // All available models are free for now
  provider: 'Anthropic',
  description: model.name.includes('Haiku') ? 'Modelo rápido e eficiente' :
               model.name.includes('Sonnet') ? 'Modelo criativo e poderoso' :
               'Modelo premium com máxima capacidade'
}));

interface ModelSelectorProps {
  isOpen: boolean;
  onClose: () => void;
  selectedModel: string;
  onSelectModel: (modelId: string) => void;
}

const getTierBadge = (tier: 'free' | 'pro' | 'ultra') => {
  switch (tier) {
    case 'free':
      return (
        <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-green-500/20 text-green-400 border border-green-500/30">
          FREE
        </span>
      );
    case 'pro':
      return (
        <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-purple-500/20 text-purple-400 border border-purple-500/30">
          PRO
        </span>
      );
    case 'ultra':
      return (
        <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-gradient-to-r from-orange-500/20 to-pink-500/20 text-orange-400 border border-orange-500/30">
          ULTRA
        </span>
      );
  }
};

export default function ModelSelector({ isOpen, onClose, selectedModel, onSelectModel }: ModelSelectorProps) {
  const [localSelectedModel, setLocalSelectedModel] = useState(selectedModel);

  useEffect(() => {
    setLocalSelectedModel(selectedModel);
  }, [selectedModel]);

  const handleSelectModel = (modelName: string) => {
    setLocalSelectedModel(modelName);
    onSelectModel(modelName);
    if (typeof window !== 'undefined') {
      localStorage.setItem('selectedModel', modelName);
    }
    onClose();
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 animate-fade-in"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
        <div className="bg-[#1A1A1B] rounded-2xl border border-white/10 shadow-2xl max-w-2xl w-full max-h-[80vh] overflow-hidden animate-scale-in">
          {/* Header */}
          <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-white">Selecionar Modelo</h2>
              <p className="text-sm text-white/60 mt-1">Escolha o modelo de IA para suas conversas</p>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-white/5 transition-colors"
            >
              <svg className="w-5 h-5 text-white/60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Models List */}
          <div className="p-4 overflow-y-auto max-h-[60vh] no-scrollbar">
            <div className="space-y-2">
              {MODELS.map((model) => (
                <div
                  key={model.id}
                  onClick={() => handleSelectModel(model.name)}
                  className={`
                    p-4 rounded-xl cursor-pointer transition-all duration-200
                    ${localSelectedModel === model.name
                      ? 'bg-purple-500/20 border-2 border-purple-500/50 shadow-lg shadow-purple-500/20'
                      : 'bg-white/5 border-2 border-transparent hover:bg-white/10 hover:border-white/10'
                    }
                  `}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-1">
                        <h3 className="font-semibold text-white">{model.displayName}</h3>
                        {!model.locked && getTierBadge(model.tier)}
                        {model.locked && (
                          <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-gray-500/20 text-gray-400 border border-gray-500/30">
                            BLOQUEADO
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-white/50 mb-2">{model.provider}</p>
                      <p className="text-sm text-white/70">{model.description}</p>
                    </div>
                    {localSelectedModel === model.name && (
                      <div className="ml-3">
                        <div className="w-6 h-6 rounded-full bg-purple-500 flex items-center justify-center">
                          <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                          </svg>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-white/10 bg-[#0A0A0B]/50">
            <div className="flex items-center justify-between">
              <div className="text-xs text-white/50">
                {MODELS.filter(m => m.locked).length > 0 ? 'Modelos bloqueados disponíveis em breve' : 'Todos os modelos disponíveis'}
              </div>
              <button
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-medium transition-colors"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
