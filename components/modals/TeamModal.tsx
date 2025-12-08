import React, { useState } from 'react';
import { Team, TeamMember, addTeam, updateTeam } from '../../utils/storage';
import { X, Users, Palette, UserPlus, Trash2 } from 'lucide-react';
import { auth } from '../../utils/firebase';

interface TeamModalProps {
  team?: Team;
  onClose: () => void;
  onSave: () => void;
}

const COLORS = [
  '#ef4444', '#f97316', '#eab308', '#22c55e',
  '#14b8a6', '#0ea5e9', '#6366f1', '#a855f7'
];

const TeamModal: React.FC<TeamModalProps> = ({ team, onClose, onSave }) => {
  const [name, setName] = useState(team?.name || '');
  const [description, setDescription] = useState(team?.description || '');
  const [color, setColor] = useState(team?.color || COLORS[4]);
  const [members, setMembers] = useState<TeamMember[]>(team?.members || []);
  const [newMemberEmail, setNewMemberEmail] = useState('');

  const handleAddMember = () => {
    if (!newMemberEmail.trim()) return;

    const newMember: TeamMember = {
      id: `temp-${Date.now()}`,
      email: newMemberEmail.trim(),
      name: newMemberEmail.split('@')[0],
      role: 'member',
      joinedAt: new Date().toISOString()
    };

    setMembers([...members, newMember]);
    setNewMemberEmail('');
  };

  const handleRemoveMember = (memberId: string) => {
    setMembers(members.filter(m => m.id !== memberId));
  };

  const handleSave = async () => {
    if (!name.trim()) return;

    const currentUser = auth.currentUser;
    if (!currentUser) return;

    const teamData: Team = {
      name: name.trim(),
      description: description.trim() || undefined,
      ownerId: team?.ownerId || currentUser.uid,
      members: members,
      color,
      createdAt: team?.createdAt || new Date().toISOString(),
    };

    if (team?.id) {
      await updateTeam(team.id, teamData);
    } else {
      await addTeam(teamData);
    }

    onSave();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-lg mx-4 p-6 rounded-2xl bg-neutral-900/95 border border-neutral-800/60 shadow-2xl animate-scale-in">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{ backgroundColor: `${color}20` }}
            >
              <Users size={20} style={{ color }} />
            </div>
            <h2 className="text-xl font-semibold text-neutral-200">
              {team ? 'Editar Equipe' : 'Nova Equipe'}
            </h2>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-all">
            <X size={20} />
          </button>
        </div>

        <div className="space-y-4">
          <input
            type="text"
            placeholder="Nome da equipe"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full p-4 rounded-xl bg-neutral-950/80 border border-neutral-800/60 text-neutral-200 placeholder-neutral-500 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all outline-none"
          />

          <textarea
            placeholder="Descrição (opcional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            className="w-full p-4 rounded-xl bg-neutral-950/80 border border-neutral-800/60 text-neutral-200 placeholder-neutral-500 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all resize-none outline-none"
          />

          <div>
            <label className="block text-sm text-neutral-400 mb-2 flex items-center gap-2">
              <Palette size={14} /> Cor
            </label>
            <div className="flex gap-2">
              {COLORS.map(c => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  className={`w-8 h-8 rounded-lg transition-all ${
                    color === c ? 'ring-2 ring-white ring-offset-2 ring-offset-neutral-900' : ''
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          {/* Members Section */}
          <div>
            <label className="block text-sm text-neutral-400 mb-2 flex items-center gap-2">
              <UserPlus size={14} /> Membros
            </label>

            <div className="flex gap-2 mb-3">
              <input
                type="email"
                placeholder="Email do membro"
                value={newMemberEmail}
                onChange={(e) => setNewMemberEmail(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddMember()}
                className="flex-1 p-3 rounded-xl bg-neutral-950/80 border border-neutral-800/60 text-neutral-200 placeholder-neutral-500 focus:border-cyan-500 transition-all outline-none"
              />
              <button
                onClick={handleAddMember}
                className="px-4 py-3 rounded-xl bg-cyan-500/20 text-cyan-400 hover:bg-cyan-500/30 transition-all"
              >
                <UserPlus size={18} />
              </button>
            </div>

            {members.length > 0 && (
              <div className="space-y-2 max-h-32 overflow-y-auto">
                {members.map(member => (
                  <div
                    key={member.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-neutral-800/50"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-neutral-700 flex items-center justify-center text-sm text-neutral-300">
                        {member.name[0].toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm text-neutral-200">{member.name}</p>
                        <p className="text-xs text-neutral-500">{member.email}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleRemoveMember(member.id)}
                      className="p-2 rounded-lg text-neutral-400 hover:text-red-400 hover:bg-red-500/10 transition-all"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={handleSave}
            className="w-full py-4 px-6 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 text-white font-medium hover:opacity-90 transition-all shadow-lg shadow-cyan-500/20"
          >
            {team ? 'Salvar Alterações' : 'Criar Equipe'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default TeamModal;
