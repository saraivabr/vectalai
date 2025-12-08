import React, { useState, useEffect } from 'react';

interface Model {
  id: string;
  name: string;
  tier: 'free' | 'pro' | 'ultra';
  provider: string;
  description: string;
}

const MODELS: Model[] = [
  { id: 'claude-haiku', name: 'Claude Haiku 4.5', tier: 'free', provider: 'Anthropic', description: 'Modelo rápido e eficiente' },
  { id: 'gpt-4.1', name: 'GPT 4.1', tier: 'free', provider: 'OpenAI', description: 'Último modelo da OpenAI' },
  { id: 'claude-sonnet', name: 'Sonnet 4.5', tier: 'pro', provider: 'Anthropic', description: 'Modelo criativo e poderoso' },
  { id: 'gemini-3', name: 'Gemini 3.0 Pro', tier: 'pro', provider: 'Google', description: 'Modelo de próxima geração' },
  { id: 'kimi-k2', name: 'Kimi K2 Thinking', tier: 'pro', provider: 'Moonshot AI', description: 'Modelo com raciocínio avançado' },
  { id: 'claude-opus', name: 'Opus 4.5', tier: 'ultra', provider: 'Anthropic', description: 'O maior modelo da Anthropic' },
  { id: 'gpt-5', name: 'GPT-5 Pro', tier: 'ultra', provider: 'OpenAI', description: 'Pensa por 5-10 minutos antes de responder' },
  { id: 'glm-4.6', name: 'GLM 4.6', tier: 'pro', provider: 'Zhipu AI', description: 'Modelo open-source poderoso' },
];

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
                        <h3 className="font-semibold text-white">{model.name}</h3>
                        {getTierBadge(model.tier)}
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
                Modelos PRO e ULTRA disponíveis em breve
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
