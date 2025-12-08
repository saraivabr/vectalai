import React, { useState, useEffect } from 'react';
import { X, Trophy, TrendingUp, MessageSquare, CheckSquare, Target, Flame, Award, Users, Crown } from 'lucide-react';
import { getUserStats, updateUserStats, UserStats } from '../utils/storage';

interface StatsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type TabType = 'overview' | 'leaderboard' | 'chat' | 'tasks' | 'mission';

// Mock data para leaderboard
const mockLeaderboard = [
  { rank: 1, username: 'ProMaster99', score: 15420, avatar: '👑' },
  { rank: 2, username: 'TaskNinja', score: 14890, avatar: '🥷' },
  { rank: 3, username: 'CodeWarrior', score: 13250, avatar: '⚔️' },
  { rank: 4, username: 'DataGenius', score: 12100, avatar: '🧠' },
  { rank: 5, username: 'SpeedRunner', score: 11500, avatar: '⚡' },
  { rank: 6, username: 'AIEnthusiast', score: 10900, avatar: '🤖' },
  { rank: 7, username: 'ProductivityPro', score: 10200, avatar: '📊' },
  { rank: 8, username: 'FocusKing', score: 9800, avatar: '🎯' },
  { rank: 9, username: 'MindfulOne', score: 9400, avatar: '🧘' },
  { rank: 10, username: 'ChampionX', score: 9100, avatar: '🏆' },
];

const StatsModal: React.FC<StatsModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [stats, setStats] = useState<UserStats>({
    todayRank: 42,
    globalRank: 50,
    tasksCompleted: 127,
    messagesSent: 543,
    dayStreak: 7,
    lastActiveDate: new Date().toISOString(),
    username: '',
  });
  const [usernameInput, setUsernameInput] = useState('');
  const [isEditingUsername, setIsEditingUsername] = useState(false);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    const userStats = await getUserStats('default-user');
    if (userStats) {
      setStats(userStats);
      setUsernameInput(userStats.username || '');
    }
  };

  const handleUsernameUpdate = async () => {
    if (usernameInput.trim()) {
      const updatedStats = { ...stats, username: usernameInput.trim() };
      await updateUserStats('default-user', updatedStats);
      setStats(updatedStats);
      setIsEditingUsername(false);
    }
  };

  // Activity Matrix - GitHub style (52 weeks, 7 days)
  const generateActivityData = () => {
    const weeks = 52;
    const days = 7;
    const data = [];
    const today = new Date();

    for (let week = 0; week < weeks; week++) {
      for (let day = 0; day < days; day++) {
        const date = new Date(today);
        date.setDate(date.getDate() - ((weeks - week - 1) * 7 + (days - day - 1)));
        const level = Math.floor(Math.random() * 5); // 0-4 levels of activity
        data.push({ date, level });
      }
    }
    return data;
  };

  const activityData = generateActivityData();

  const getActivityColor = (level: number) => {
    switch (level) {
      case 0: return '#18181B';
      case 1: return '#14532d';
      case 2: return '#166534';
      case 3: return '#22c55e';
      case 4: return '#4ade80';
      default: return '#18181B';
    }
  };

  const totalPlayers = 65439;
  const percentile = ((totalPlayers - stats.globalRank) / totalPlayers * 100).toFixed(2);

  if (!isOpen) return null;

  const tabs: { id: TabType; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Visão Geral', icon: <Trophy size={16} /> },
    { id: 'leaderboard', label: 'Classificação', icon: <Crown size={16} /> },
    { id: 'chat', label: 'Chat', icon: <MessageSquare size={16} /> },
    { id: 'tasks', label: 'Tarefas', icon: <CheckSquare size={16} /> },
    { id: 'mission', label: 'Missões', icon: <Target size={16} /> },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="w-full h-full max-w-full max-h-full bg-[#09090B] overflow-hidden flex flex-col animate-scale-in">
        {/* Header */}
        <div className="flex items-center justify-between px-8 py-6 border-b border-white/10 bg-[#0D0D0F]">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center">
              <Trophy className="text-white" size={20} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">Estatísticas e Conquistas</h1>
              <p className="text-sm text-gray-400">Acompanhe seu progresso e competição</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/5 transition-all"
          >
            <X size={24} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-2 px-8 py-4 border-b border-white/10 bg-[#0D0D0F]">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${
                activeTab === tab.id
                  ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white shadow-lg'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              {tab.icon}
              <span className="font-medium">{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-8 py-6 custom-scrollbar-thin">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Username Section */}
              <div className="card-gradient p-6">
                <h2 className="text-lg font-semibold text-white mb-4">Seu Nome de Usuário</h2>
                <div className="flex items-center gap-4">
                  {isEditingUsername ? (
                    <>
                      <input
                        type="text"
                        value={usernameInput}
                        onChange={(e) => setUsernameInput(e.target.value)}
                        placeholder="Digite seu nome de usuário"
                        className="flex-1 px-4 py-3 rounded-xl bg-[#1F1F23] border border-white/10 text-white placeholder-gray-500 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 outline-none"
                      />
                      <button
                        onClick={handleUsernameUpdate}
                        className="px-6 py-3 rounded-xl bg-gradient-to-r from-purple-500 to-blue-500 text-white font-medium hover:opacity-90 transition-all"
                      >
                        Salvar
                      </button>
                      <button
                        onClick={() => setIsEditingUsername(false)}
                        className="px-6 py-3 rounded-xl bg-white/5 text-gray-400 hover:text-white hover:bg-white/10 transition-all"
                      >
                        Cancelar
                      </button>
                    </>
                  ) : (
                    <>
                      <div className="flex-1">
                        <p className="text-2xl font-bold text-white">
                          {stats.username || 'Definir nome de usuário'}
                        </p>
                        {!stats.username && (
                          <p className="text-sm text-gray-500 mt-1">Configure seu nome para aparecer no ranking</p>
                        )}
                      </div>
                      <button
                        onClick={() => setIsEditingUsername(true)}
                        className="px-6 py-3 rounded-xl bg-white/5 text-gray-400 hover:text-white hover:bg-white/10 transition-all"
                      >
                        {stats.username ? 'Editar' : 'Configurar'}
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Stats Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {/* Today Rank */}
                <div className="card-gradient p-6 hover:scale-105 transition-transform">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-400">HOJE</span>
                    <TrendingUp className="text-yellow-500" size={20} />
                  </div>
                  <div className="text-3xl font-bold text-white mb-1">#{stats.todayRank}</div>
                  <div className="text-xs text-gray-500">Ranking Diário</div>
                </div>

                {/* Global Rank */}
                <div className="card-gradient p-6 hover:scale-105 transition-transform">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-400">GLOBAL</span>
                    <Crown className="text-purple-500" size={20} />
                  </div>
                  <div className="text-3xl font-bold text-white mb-1">#{stats.globalRank}</div>
                  <div className="text-xs text-gray-500">Top {percentile}%</div>
                </div>

                {/* Tasks Completed */}
                <div className="card-gradient p-6 hover:scale-105 transition-transform">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-400">TAREFAS</span>
                    <CheckSquare className="text-green-500" size={20} />
                  </div>
                  <div className="text-3xl font-bold text-white mb-1">{stats.tasksCompleted}</div>
                  <div className="text-xs text-gray-500">Completadas</div>
                </div>

                {/* Messages Sent */}
                <div className="card-gradient p-6 hover:scale-105 transition-transform">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-400">MENSAGENS</span>
                    <MessageSquare className="text-blue-500" size={20} />
                  </div>
                  <div className="text-3xl font-bold text-white mb-1">{stats.messagesSent}</div>
                  <div className="text-xs text-gray-500">Enviadas</div>
                </div>
              </div>

              {/* Total Players & Streak */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Total Players */}
                <div className="card-gradient p-6">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-full bg-gradient-to-br from-purple-500/20 to-blue-500/20 flex items-center justify-center">
                      <Users className="text-purple-400" size={28} />
                    </div>
                    <div>
                      <div className="text-2xl font-bold text-white">{totalPlayers.toLocaleString()}</div>
                      <div className="text-sm text-gray-400">Total de Jogadores Ativos</div>
                    </div>
                  </div>
                </div>

                {/* Day Streak */}
                <div className="card-gradient p-6">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-full bg-gradient-to-br from-yellow-500/20 to-orange-500/20 flex items-center justify-center">
                      <Flame className="text-yellow-500" size={28} />
                    </div>
                    <div>
                      <div className="text-2xl font-bold text-white flex items-center gap-2">
                        {stats.dayStreak} dias
                        <Flame className="text-yellow-500 animate-pulse" size={20} />
                      </div>
                      <div className="text-sm text-gray-400">Sequência de Atividade</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Activity Matrix */}
              <div className="card-gradient p-6">
                <h2 className="text-lg font-semibold text-white mb-6">Matriz de Atividade</h2>
                <div className="overflow-x-auto pb-4">
                  <div className="inline-flex gap-1">
                    {Array.from({ length: 52 }).map((_, weekIndex) => (
                      <div key={weekIndex} className="flex flex-col gap-1">
                        {Array.from({ length: 7 }).map((_, dayIndex) => {
                          const dataIndex = weekIndex * 7 + dayIndex;
                          const activity = activityData[dataIndex];
                          return (
                            <div
                              key={dayIndex}
                              className="w-3 h-3 rounded-sm transition-all hover:scale-125 cursor-pointer"
                              style={{ backgroundColor: getActivityColor(activity.level) }}
                              title={activity.date.toLocaleDateString()}
                            />
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-4 mt-4 text-xs text-gray-500">
                  <span>Menos</span>
                  <div className="flex gap-1">
                    {[0, 1, 2, 3, 4].map((level) => (
                      <div
                        key={level}
                        className="w-3 h-3 rounded-sm"
                        style={{ backgroundColor: getActivityColor(level) }}
                      />
                    ))}
                  </div>
                  <span>Mais</span>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'leaderboard' && (
            <div className="space-y-6">
              <div className="card-gradient p-6">
                <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                  <Trophy className="text-yellow-500" />
                  Top 10 Jogadores de Hoje
                </h2>
                <div className="space-y-2">
                  {mockLeaderboard.map((player) => (
                    <div
                      key={player.rank}
                      className={`flex items-center gap-4 p-4 rounded-xl transition-all ${
                        player.rank <= 3
                          ? 'bg-gradient-to-r from-yellow-500/10 to-orange-500/10 border border-yellow-500/20'
                          : 'bg-white/5 hover:bg-white/10'
                      }`}
                    >
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${
                        player.rank === 1 ? 'bg-yellow-500 text-black' :
                        player.rank === 2 ? 'bg-gray-400 text-black' :
                        player.rank === 3 ? 'bg-orange-600 text-white' :
                        'bg-white/10 text-gray-400'
                      }`}>
                        {player.rank}
                      </div>
                      <div className="text-2xl">{player.avatar}</div>
                      <div className="flex-1">
                        <div className="text-white font-semibold">{player.username}</div>
                        <div className="text-sm text-gray-400">{player.score.toLocaleString()} pontos</div>
                      </div>
                      {player.rank <= 3 && (
                        <Award className={
                          player.rank === 1 ? 'text-yellow-500' :
                          player.rank === 2 ? 'text-gray-400' :
                          'text-orange-600'
                        } size={24} />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'chat' && (
            <div className="card-gradient p-6">
              <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                <MessageSquare className="text-blue-500" />
                Estatísticas de Chat
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center p-6 bg-white/5 rounded-xl">
                  <div className="text-4xl font-bold text-blue-400 mb-2">{stats.messagesSent}</div>
                  <div className="text-sm text-gray-400">Total de Mensagens</div>
                </div>
                <div className="text-center p-6 bg-white/5 rounded-xl">
                  <div className="text-4xl font-bold text-purple-400 mb-2">
                    {Math.floor(stats.messagesSent / Math.max(stats.dayStreak, 1))}
                  </div>
                  <div className="text-sm text-gray-400">Média por Dia</div>
                </div>
                <div className="text-center p-6 bg-white/5 rounded-xl">
                  <div className="text-4xl font-bold text-green-400 mb-2">
                    {Math.floor(stats.messagesSent * 0.85)}
                  </div>
                  <div className="text-sm text-gray-400">Respostas Recebidas</div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'tasks' && (
            <div className="card-gradient p-6">
              <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                <CheckSquare className="text-green-500" />
                Estatísticas de Tarefas
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center p-6 bg-white/5 rounded-xl">
                  <div className="text-4xl font-bold text-green-400 mb-2">{stats.tasksCompleted}</div>
                  <div className="text-sm text-gray-400">Tarefas Completas</div>
                </div>
                <div className="text-center p-6 bg-white/5 rounded-xl">
                  <div className="text-4xl font-bold text-purple-400 mb-2">
                    {Math.floor(stats.tasksCompleted / Math.max(stats.dayStreak, 1))}
                  </div>
                  <div className="text-sm text-gray-400">Média por Dia</div>
                </div>
                <div className="text-center p-6 bg-white/5 rounded-xl">
                  <div className="text-4xl font-bold text-yellow-400 mb-2">
                    {Math.floor(stats.tasksCompleted * 0.15)}
                  </div>
                  <div className="text-sm text-gray-400">Tarefas Pendentes</div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'mission' && (
            <div className="card-gradient p-6">
              <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                <Target className="text-red-500" />
                Missões e Desafios
              </h2>
              <div className="space-y-4">
                <div className="p-4 bg-white/5 rounded-xl border border-green-500/20">
                  <div className="flex items-center justify-between mb-2">
                    <div className="font-semibold text-white">Complete 10 tarefas hoje</div>
                    <div className="text-green-400 font-bold">8/10</div>
                  </div>
                  <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-green-500 to-emerald-500" style={{ width: '80%' }} />
                  </div>
                </div>
                <div className="p-4 bg-white/5 rounded-xl border border-blue-500/20">
                  <div className="flex items-center justify-between mb-2">
                    <div className="font-semibold text-white">Envie 50 mensagens esta semana</div>
                    <div className="text-blue-400 font-bold">35/50</div>
                  </div>
                  <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-blue-500 to-cyan-500" style={{ width: '70%' }} />
                  </div>
                </div>
                <div className="p-4 bg-white/5 rounded-xl border border-yellow-500/20">
                  <div className="flex items-center justify-between mb-2">
                    <div className="font-semibold text-white">Mantenha 30 dias de sequência</div>
                    <div className="text-yellow-400 font-bold">{stats.dayStreak}/30</div>
                  </div>
                  <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-yellow-500 to-orange-500"
                      style={{ width: `${(stats.dayStreak / 30) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StatsModal;
