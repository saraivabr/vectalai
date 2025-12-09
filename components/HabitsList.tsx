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
    <div className="flex flex-col h-full w-full mx-auto p-8 animate-fade-in bg-[#09090B]">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-medium text-white/90 mb-1">Hábitos</h1>
          <p className="text-sm text-white/40">{habits.length} hábitos ativos</p>
        </div>

        <button
          onClick={() => { setEditingHabit(undefined); setShowModal(true); }}
          className="px-4 py-2 rounded-lg bg-white/5 text-white/70 hover:bg-white/10 hover:text-white transition-all border border-white/10"
        >
          <Plus size={18} />
        </button>
      </div>

      {/* Days Header */}
      <div className="grid grid-cols-[1fr,repeat(7,44px)] gap-3 mb-4 px-4">
        <div />
        {last7Days.map(day => (
          <div key={day.date} className="text-center">
            <p className="text-[10px] text-white/30 uppercase tracking-wider mb-1">{day.dayName}</p>
            <p className="text-sm text-white/60 font-light">{day.dayNum}</p>
          </div>
        ))}
      </div>

      {/* Habits List */}
      <div className="flex-1 overflow-y-auto space-y-2">
        {habits.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-16 h-16 mx-auto mb-4 rounded-xl bg-white/5 flex items-center justify-center">
              <Target className="w-8 h-8 text-white/20" />
            </div>
            <p className="text-lg font-light text-white/40 mb-1">Nenhum hábito</p>
            <p className="text-sm text-white/25">Crie hábitos para construir sua rotina</p>
          </div>
        ) : (
          habits.map(habit => {
            const completedCount = last7Days.filter(d => isCompleted(habit, d.date)).length;

            return (
              <div
                key={habit.id}
                className="group grid grid-cols-[1fr,repeat(7,44px)] gap-3 p-4 rounded-lg bg-white/[0.02] border border-white/5 hover:bg-white/[0.04] hover:border-white/10 transition-all items-center"
              >
                {/* Habit Info */}
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
                    style={{ backgroundColor: `${habit.color}15` }}
                  >
                    <Target size={16} style={{ color: habit.color, opacity: 0.7 }} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h4 className="font-light text-white/80 truncate">{habit.name}</h4>
                      {habit.currentStreak > 0 && (
                        <span className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-orange-500/10 text-orange-400/80 text-xs font-light">
                          <Flame size={11} />
                          {habit.currentStreak}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-white/30 font-light mt-0.5">
                      <span>{completedCount}/7</span>
                      {habit.longestStreak > 0 && (
                        <span className="flex items-center gap-1">
                          <Trophy size={9} /> {habit.longestStreak}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => { setEditingHabit(habit); setShowModal(true); }}
                      className="p-1.5 rounded text-white/30 hover:text-white/70 hover:bg-white/5 transition-all"
                    >
                      <Edit size={14} />
                    </button>
                    <button
                      onClick={() => handleDelete(habit.id!)}
                      className="p-1.5 rounded text-white/30 hover:text-red-400/70 hover:bg-red-500/5 transition-all"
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
                      className={`w-9 h-9 mx-auto rounded-lg flex items-center justify-center transition-all ${
                        completed
                          ? 'text-white'
                          : 'bg-white/[0.03] border border-white/[0.07] hover:bg-white/[0.06] hover:border-white/10'
                      }`}
                      style={completed ? { backgroundColor: `${habit.color}`, opacity: 0.9 } : {}}
                    >
                      {completed && <Check size={16} />}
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
