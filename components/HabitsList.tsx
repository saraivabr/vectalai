import React, { useState, useEffect } from 'react';
import { Habit, getHabits, deleteHabit, completeHabitForDate } from '../utils/storage';
import { useRefresh } from '../contexts/RefreshContext';
import HabitModal from './modals/HabitModal';
import { Target, Plus, Trash2, Edit, Flame, Trophy, Check } from 'lucide-react';

const HabitsList: React.FC = () => {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | undefined>();
  const { refreshKey, triggerRefresh } = useRefresh();

  // Get last 7 days
  const getLast7Days = () => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      days.push({
        date: date.toISOString().split('T')[0],
        dayName: date.toLocaleDateString('pt-BR', { weekday: 'short' }).slice(0, 3),
        dayNum: date.getDate()
      });
    }
    return days;
  };

  const last7Days = getLast7Days();

  useEffect(() => {
    async function fetchData() {
      const habitsData = await getHabits();
      setHabits((habitsData as Habit[]).filter(h => !h.isArchived));
    }
    fetchData();
  }, [refreshKey]);

  const handleDelete = async (id: string) => {
    await deleteHabit(id);
    triggerRefresh();
  };

  const handleToggleDay = async (habitId: string, date: string) => {
    await completeHabitForDate(habitId, date);
    triggerRefresh();
  };

  const isCompleted = (habit: Habit, date: string) => {
    return habit.completedDates?.includes(date) || false;
  };

  return (
    <div className="flex flex-col h-full w-full mx-auto p-6 animate-fade-in bg-[#09090B]">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center">
            <Target size={20} className="text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-neutral-200">Hábitos</h1>
            <p className="text-sm text-neutral-500">{habits.length} hábitos ativos</p>
          </div>
        </div>

        <button
          onClick={() => { setEditingHabit(undefined); setShowModal(true); }}
          className="w-10 h-10 rounded-full bg-white flex items-center justify-center hover:bg-neutral-100 transition-all shadow-lg"
        >
          <Plus size={20} className="text-black" />
        </button>
      </div>

      {/* Days Header */}
      <div className="grid grid-cols-[1fr,repeat(7,48px)] gap-2 mb-4 px-4">
        <div />
        {last7Days.map(day => (
          <div key={day.date} className="text-center">
            <p className="text-xs text-neutral-500 uppercase">{day.dayName}</p>
            <p className="text-sm text-neutral-300">{day.dayNum}</p>
          </div>
        ))}
      </div>

      {/* Habits List */}
      <div className="flex-1 overflow-y-auto space-y-3">
        {habits.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-green-500/20 to-emerald-500/20 flex items-center justify-center">
              <Target className="w-10 h-10 text-green-600/50" />
            </div>
            <p className="text-xl font-semibold text-gray-400 mb-2">Nenhum hábito</p>
            <p className="text-gray-500">Crie hábitos para construir sua rotina</p>
          </div>
        ) : (
          habits.map(habit => {
            const completedCount = last7Days.filter(d => isCompleted(habit, d.date)).length;

            return (
              <div
                key={habit.id}
                className="group grid grid-cols-[1fr,repeat(7,48px)] gap-2 p-4 rounded-xl bg-neutral-900/40 border border-neutral-800/60 hover:border-neutral-700/60 transition-all items-center"
              >
                {/* Habit Info */}
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{ backgroundColor: `${habit.color}20` }}
                  >
                    <Target size={18} style={{ color: habit.color }} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h4 className="font-medium text-neutral-200 truncate">{habit.name}</h4>
                      {habit.currentStreak > 0 && (
                        <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-orange-500/20 text-orange-400 text-xs">
                          <Flame size={12} />
                          {habit.currentStreak}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-neutral-500">
                      <span>{completedCount}/7 esta semana</span>
                      {habit.longestStreak > 0 && (
                        <span className="flex items-center gap-1">
                          <Trophy size={10} /> {habit.longestStreak} max
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all">
                    <button
                      onClick={() => { setEditingHabit(habit); setShowModal(true); }}
                      className="p-2 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-all"
                    >
                      <Edit size={14} />
                    </button>
                    <button
                      onClick={() => handleDelete(habit.id!)}
                      className="p-2 rounded-lg text-neutral-400 hover:text-red-400 hover:bg-red-500/10 transition-all"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {/* Day Checkboxes */}
                {last7Days.map(day => {
                  const completed = isCompleted(habit, day.date);
                  return (
                    <button
                      key={day.date}
                      onClick={() => handleToggleDay(habit.id!, day.date)}
                      className={`w-10 h-10 mx-auto rounded-xl flex items-center justify-center transition-all ${
                        completed
                          ? 'text-white'
                          : 'bg-neutral-800/50 border border-neutral-700/50 hover:border-neutral-600'
                      }`}
                      style={completed ? { backgroundColor: habit.color } : {}}
                    >
                      {completed && <Check size={18} />}
                    </button>
                  );
                })}
              </div>
            );
          })
        )}
      </div>

      {showModal && (
        <HabitModal
          habit={editingHabit}
          onClose={() => { setShowModal(false); setEditingHabit(undefined); }}
          onSave={() => triggerRefresh()}
        />
      )}
    </div>
  );
};

export default HabitsList;
