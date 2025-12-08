import React, { useState, useEffect } from 'react';
import { getUserContext, updateUserContext, UserContext as UserContextType } from '../utils/storage';
import { auth } from '../utils/firebase';

interface UserContextProps {}

const UserContext: React.FC<UserContextProps> = () => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [userContext, setUserContext] = useState<UserContextType | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    workingHours: '',
    timezone: '',
    preferences: {
      language: 'pt-BR',
      workStyle: '',
      priorities: '',
      communicationStyle: '',
    }
  });

  useEffect(() => {
    loadUserContext();
  }, []);

  const loadUserContext = async () => {
    try {
      const user = auth.currentUser;
      if (user) {
        const context = await getUserContext(user.uid);
        if (context) {
          setUserContext(context);
          setFormData({
            name: context.name || '',
            workingHours: context.workingHours || '',
            timezone: context.timezone || '',
            preferences: {
              language: context.preferences?.language || 'pt-BR',
              workStyle: context.preferences?.workStyle || '',
              priorities: context.preferences?.priorities || '',
              communicationStyle: context.preferences?.communicationStyle || '',
            }
          });
        }
      }
    } catch (error) {
      console.error('Error loading user context:', error);
    }
  };

  const handleSave = async () => {
    try {
      const user = auth.currentUser;
      if (user) {
        await updateUserContext(user.uid, {
          name: formData.name,
          workingHours: formData.workingHours,
          timezone: formData.timezone,
          preferences: formData.preferences,
        });
        await loadUserContext();
        setIsEditing(false);
      }
    } catch (error) {
      console.error('Error saving user context:', error);
    }
  };

  const getCompletionPercentage = () => {
    if (!userContext) return 0;
    let filled = 0;
    let total = 6;

    if (userContext.name) filled++;
    if (userContext.workingHours) filled++;
    if (userContext.timezone) filled++;
    if (userContext.preferences?.workStyle) filled++;
    if (userContext.preferences?.priorities) filled++;
    if (userContext.preferences?.communicationStyle) filled++;

    return Math.round((filled / total) * 100);
  };

  const completionPercentage = getCompletionPercentage();

  return (
    <div className="w-full border-b border-white/10 bg-[#09090B]">
      <div className="max-w-7xl mx-auto px-6">
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="w-full flex items-center justify-between py-3 hover:bg-white/5 transition-colors rounded-lg px-4"
        >
          <div className="flex items-center gap-3">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-purple-400"
            >
              <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path>
              <circle cx="12" cy="7" r="4"></circle>
            </svg>
            <span className="text-sm font-medium text-white">Contexto do Usuario</span>
            <div className="flex items-center gap-2">
              <div className="w-32 h-2 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-purple-500 to-blue-500 transition-all duration-300"
                  style={{ width: `${completionPercentage}%` }}
                ></div>
              </div>
              <span className="text-xs text-gray-400">{completionPercentage}%</span>
            </div>
          </div>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={`text-gray-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
          >
            <path d="M6 9l6 6 6-6"></path>
          </svg>
        </button>

        {isExpanded && (
          <div className="pb-4 px-4">
            <div className="bg-white/5 rounded-lg p-4 space-y-4">
              {!isEditing ? (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs text-gray-400">Nome</label>
                      <p className="text-sm text-white">{userContext?.name || 'Nao definido'}</p>
                    </div>
                    <div>
                      <label className="text-xs text-gray-400">Horario de Trabalho</label>
                      <p className="text-sm text-white">{userContext?.workingHours || 'Nao definido'}</p>
                    </div>
                    <div>
                      <label className="text-xs text-gray-400">Fuso Horario</label>
                      <p className="text-sm text-white">{userContext?.timezone || 'Nao definido'}</p>
                    </div>
                    <div>
                      <label className="text-xs text-gray-400">Estilo de Trabalho</label>
                      <p className="text-sm text-white">{userContext?.preferences?.workStyle || 'Nao definido'}</p>
                    </div>
                    <div>
                      <label className="text-xs text-gray-400">Prioridades</label>
                      <p className="text-sm text-white">{userContext?.preferences?.priorities || 'Nao definido'}</p>
                    </div>
                    <div>
                      <label className="text-xs text-gray-400">Estilo de Comunicacao</label>
                      <p className="text-sm text-white">{userContext?.preferences?.communicationStyle || 'Nao definido'}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setIsEditing(true)}
                    className="w-full px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-sm rounded-lg transition-colors"
                  >
                    Editar Contexto
                  </button>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs text-gray-400 block mb-1">Nome</label>
                      <input
                        type="text"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        className="w-full px-3 py-2 bg-white/10 text-white text-sm rounded-lg border border-white/20 focus:border-purple-500 focus:outline-none"
                        placeholder="Seu nome"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 block mb-1">Horario de Trabalho</label>
                      <input
                        type="text"
                        value={formData.workingHours}
                        onChange={(e) => setFormData({ ...formData, workingHours: e.target.value })}
                        className="w-full px-3 py-2 bg-white/10 text-white text-sm rounded-lg border border-white/20 focus:border-purple-500 focus:outline-none"
                        placeholder="ex: 9h-18h"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 block mb-1">Fuso Horario</label>
                      <input
                        type="text"
                        value={formData.timezone}
                        onChange={(e) => setFormData({ ...formData, timezone: e.target.value })}
                        className="w-full px-3 py-2 bg-white/10 text-white text-sm rounded-lg border border-white/20 focus:border-purple-500 focus:outline-none"
                        placeholder="ex: America/Sao_Paulo"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 block mb-1">Estilo de Trabalho</label>
                      <input
                        type="text"
                        value={formData.preferences.workStyle}
                        onChange={(e) => setFormData({
                          ...formData,
                          preferences: { ...formData.preferences, workStyle: e.target.value }
                        })}
                        className="w-full px-3 py-2 bg-white/10 text-white text-sm rounded-lg border border-white/20 focus:border-purple-500 focus:outline-none"
                        placeholder="ex: Agil, meticuloso, criativo"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 block mb-1">Prioridades</label>
                      <input
                        type="text"
                        value={formData.preferences.priorities}
                        onChange={(e) => setFormData({
                          ...formData,
                          preferences: { ...formData.preferences, priorities: e.target.value }
                        })}
                        className="w-full px-3 py-2 bg-white/10 text-white text-sm rounded-lg border border-white/20 focus:border-purple-500 focus:outline-none"
                        placeholder="ex: Qualidade, rapidez, inovacao"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-gray-400 block mb-1">Estilo de Comunicacao</label>
                      <input
                        type="text"
                        value={formData.preferences.communicationStyle}
                        onChange={(e) => setFormData({
                          ...formData,
                          preferences: { ...formData.preferences, communicationStyle: e.target.value }
                        })}
                        className="w-full px-3 py-2 bg-white/10 text-white text-sm rounded-lg border border-white/20 focus:border-purple-500 focus:outline-none"
                        placeholder="ex: Direto, detalhado, informal"
                      />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={handleSave}
                      className="flex-1 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-sm rounded-lg transition-colors"
                    >
                      Salvar
                    </button>
                    <button
                      onClick={() => setIsEditing(false)}
                      className="flex-1 px-4 py-2 bg-white/10 hover:bg-white/20 text-white text-sm rounded-lg transition-colors"
                    >
                      Cancelar
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default UserContext;
