import React, { useState, useEffect } from 'react';
import { Team, getTeams, deleteTeam, Task, getTasks } from '../utils/storage';
import { useRefresh } from '../contexts/RefreshContext';
import TeamModal from './modals/TeamModal';
import { Users, Plus, Trash2, Edit, Crown } from 'lucide-react';
import { auth } from '../utils/firebase';

const TeamsList: React.FC = () => {
  const [teams, setTeams] = useState<Team[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editingTeam, setEditingTeam] = useState<Team | undefined>();
  const { refreshKey, triggerRefresh } = useRefresh();

  useEffect(() => {
    async function fetchData() {
      const [teamsData, tasksData] = await Promise.all([getTeams(), getTasks()]);
      setTeams(teamsData as Team[]);
      setTasks(tasksData as Task[]);
    }
    fetchData();
  }, [refreshKey]);

  const handleDelete = async (id: string) => {
    await deleteTeam(id);
    triggerRefresh();
  };

  const getTeamTaskCount = (teamId: string) => {
    return tasks.filter(t => t.teamId === teamId).length;
  };

  const currentUserId = auth.currentUser?.uid;

  return (
    <div className="flex flex-col h-full w-full mx-auto p-6 animate-fade-in bg-[#09090B]">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-500 flex items-center justify-center">
            <Users size={20} className="text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-neutral-200">Equipes</h1>
            <p className="text-sm text-neutral-500">{teams.length} equipes</p>
          </div>
        </div>

        <button
          onClick={() => { setEditingTeam(undefined); setShowModal(true); }}
          className="w-10 h-10 rounded-full bg-white flex items-center justify-center hover:bg-neutral-100 transition-all shadow-lg"
        >
          <Plus size={20} className="text-black" />
        </button>
      </div>

      {/* Teams Grid */}
      <div className="flex-1 overflow-y-auto">
        {teams.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-blue-500/20 flex items-center justify-center">
              <Users className="w-10 h-10 text-cyan-600/50" />
            </div>
            <p className="text-xl font-semibold text-gray-400 mb-2">Nenhuma equipe</p>
            <p className="text-gray-500">Crie equipes para colaborar em projetos</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {teams.map(team => {
              const isOwner = team.ownerId === currentUserId;
              const taskCount = getTeamTaskCount(team.id!);

              return (
                <div
                  key={team.id}
                  className="group p-5 rounded-xl bg-neutral-900/40 border border-neutral-800/60 hover:border-neutral-700/60 transition-all"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center"
                      style={{ backgroundColor: `${team.color}20` }}
                    >
                      <Users size={24} style={{ color: team.color }} />
                    </div>
                    {isOwner && (
                      <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-amber-500/20 text-amber-400 text-xs">
                        <Crown size={12} />
                        Owner
                      </div>
                    )}
                  </div>

                  <h3 className="text-lg font-semibold text-neutral-200 mb-1">{team.name}</h3>
                  {team.description && (
                    <p className="text-sm text-neutral-500 mb-4 line-clamp-2">{team.description}</p>
                  )}

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex -space-x-2">
                        {team.members.slice(0, 3).map((member, idx) => (
                          <div
                            key={member.id}
                            className="w-7 h-7 rounded-full bg-neutral-700 border-2 border-neutral-900 flex items-center justify-center text-xs text-neutral-300"
                            style={{ zIndex: 3 - idx }}
                          >
                            {member.name[0].toUpperCase()}
                          </div>
                        ))}
                        {team.members.length > 3 && (
                          <div className="w-7 h-7 rounded-full bg-neutral-700 border-2 border-neutral-900 flex items-center justify-center text-xs text-neutral-400">
                            +{team.members.length - 3}
                          </div>
                        )}
                      </div>
                      <span className="text-xs text-neutral-500">
                        {team.members.length + 1} membros
                      </span>
                    </div>

                    <span className="text-xs text-neutral-500">
                      {taskCount} tarefas
                    </span>
                  </div>

                  {isOwner && (
                    <div className="flex items-center gap-2 mt-4 pt-4 border-t border-neutral-800/60 opacity-0 group-hover:opacity-100 transition-all">
                      <button
                        onClick={() => { setEditingTeam(team); setShowModal(true); }}
                        className="flex-1 flex items-center justify-center gap-2 p-2 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-all"
                      >
                        <Edit size={14} />
                        Editar
                      </button>
                      <button
                        onClick={() => handleDelete(team.id!)}
                        className="flex-1 flex items-center justify-center gap-2 p-2 rounded-lg text-neutral-400 hover:text-red-400 hover:bg-red-500/10 transition-all"
                      >
                        <Trash2 size={14} />
                        Excluir
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {showModal && (
        <TeamModal
          team={editingTeam}
          onClose={() => { setShowModal(false); setEditingTeam(undefined); }}
          onSave={() => triggerRefresh()}
        />
      )}
    </div>
  );
};

export default TeamsList;
