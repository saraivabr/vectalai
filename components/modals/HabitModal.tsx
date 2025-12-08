import React, { useState } from 'react';
import { Habit, addHabit, updateHabit } from '../../utils/storage';
import { X, Target, Palette } from 'lucide-react';
import { auth } from '../../utils/firebase';

interface HabitModalProps {
  habit?: Habit;
  onClose: () => void;
  onSave: () => void;
}

const COLORS = [
  '#ef4444', '#f97316', '#f59e0b', '#eab308',
  '#84cc16', '#22c55e', '#14b8a6', '#06b6d4',
  '#0ea5e9', '#3b82f6', '#6366f1', '#8b5cf6',
  '#a855f7', '#d946ef', '#ec4899', '#f43f5e'
];

const DAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

const HabitModal: React.FC<HabitModalProps> = ({ habit, onClose, onSave }) => {
  const [name, setName] = useState(habit?.name || '');
  const [description, setDescription] = useState(habit?.description || '');
  const [frequency, setFrequency] = useState<Habit['frequency']>(habit?.frequency || 'daily');
  const [customDays, setCustomDays] = useState<number[]>(habit?.customDays || [1, 2, 3, 4, 5]);
  const [targetCount, setTargetCount] = useState(habit?.targetCount || 1);
  const [color, setColor] = useState(habit?.color || COLORS[5]);

  const toggleDay = (day: number) => {
    setCustomDays(prev =>
      prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day].sort()
    );
  };

  const handleSave = async () => {
    if (!name.trim()) return;

    const habitData: Habit = {
      name: name.trim(),
      description: description.trim() || undefined,
      frequency,
      customDays: frequency === 'custom' ? customDays : undefined,
      targetCount,
      currentStreak: habit?.currentStreak || 0,
      longestStreak: habit?.longestStreak || 0,
      completedDates: habit?.completedDates || [],
      color,
      userId: auth.currentUser?.uid || '',
      createdAt: habit?.createdAt || new Date().toISOString(),
    };

    if (habit?.id) {
      await updateHabit(habit.id, habitData);
    } else {
      await addHabit(habitData);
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
              <Target size={20} style={{ color }} />
            </div>
            <h2 className="text-xl font-semibold text-neutral-200">
              {habit ? 'Editar Hábito' : 'Novo Hábito'}
            </h2>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-all">
            <X size={20} />
          </button>
        </div>

        <div className="space-y-4">
          <input
            type="text"
            placeholder="Nome do hábito"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full p-4 rounded-xl bg-neutral-950/80 border border-neutral-800/60 text-neutral-200 placeholder-neutral-500 focus:border-green-500 focus:ring-2 focus:ring-green-500/20 transition-all outline-none"
          />

          <textarea
            placeholder="Descrição (opcional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            className="w-full p-4 rounded-xl bg-neutral-950/80 border border-neutral-800/60 text-neutral-200 placeholder-neutral-500 focus:border-green-500 focus:ring-2 focus:ring-green-500/20 transition-all resize-none outline-none"
          />

          <div>
            <label className="block text-sm text-neutral-400 mb-2">Frequência</label>
            <div className="flex gap-2">
              {(['daily', 'weekly', 'custom'] as const).map(freq => (
                <button
                  key={freq}
                  onClick={() => setFrequency(freq)}
                  className={`flex-1 p-3 rounded-xl border transition-all ${
                    frequency === freq
                      ? 'bg-green-500/20 border-green-500 text-green-400'
                      : 'bg-neutral-950/80 border-neutral-800 text-neutral-400 hover:border-neutral-700'
                  }`}
                >
                  {freq === 'daily' ? 'Diário' : freq === 'weekly' ? 'Semanal' : 'Personalizado'}
                </button>
              ))}
            </div>
          </div>

          {frequency === 'custom' && (
            <div>
              <label className="block text-sm text-neutral-400 mb-2">Dias da Semana</label>
              <div className="flex gap-2">
                {DAYS.map((day, index) => (
                  <button
                    key={index}
                    onClick={() => toggleDay(index)}
                    className={`flex-1 p-2 rounded-lg text-sm transition-all ${
                      customDays.includes(index)
                        ? 'bg-green-500/20 border border-green-500 text-green-400'
                        : 'bg-neutral-950/80 border border-neutral-800 text-neutral-500 hover:border-neutral-700'
                    }`}
                  >
                    {day}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm text-neutral-400 mb-2">Meta (vezes por período)</label>
            <input
              type="number"
              min={1}
              max={10}
              value={targetCount}
              onChange={(e) => setTargetCount(parseInt(e.target.value) || 1)}
              className="w-full p-3 rounded-xl bg-neutral-950/80 border border-neutral-800/60 text-neutral-200 focus:border-green-500 transition-all outline-none"
            />
          </div>

          <div>
            <label className="block text-sm text-neutral-400 mb-2 flex items-center gap-2">
              <Palette size={14} /> Cor
            </label>
            <div className="grid grid-cols-8 gap-2">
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

          <button
            onClick={handleSave}
            className="w-full py-4 px-6 rounded-xl bg-gradient-to-r from-green-500 to-emerald-500 text-white font-medium hover:opacity-90 transition-all shadow-lg shadow-green-500/20"
          >
            {habit ? 'Salvar Alterações' : 'Criar Hábito'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default HabitModal;
