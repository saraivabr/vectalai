import React, { useState, useEffect } from 'react';
import { Task, getTasks } from '../utils/storage';
import { ChevronLeft, ChevronRight, Plus, Calendar as CalendarIcon } from 'lucide-react';

interface CalendarViewProps {
  onClose?: () => void;
}

type ViewMode = 'day' | 'week';

const CalendarView: React.FC<CalendarViewProps> = ({ onClose }) => {
  const [tasks, setTasksState] = useState<Task[]>([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<ViewMode>('day');
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    async function fetchTasks() {
      const tasksData = await getTasks();
      setTasksState(tasksData as Task[]);
    }
    fetchTasks();
  }, []);

  // Update current time every minute
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  const hours = Array.from({ length: 16 }, (_, i) => i + 8); // 8AM to 11PM

  const getTasksForDate = (date: Date) => {
    return tasks.filter(task => {
      if (!task.dueDate) return false;
      const taskDate = new Date(task.dueDate);
      return taskDate.toDateString() === date.toDateString();
    });
  };

  const getWeekDays = () => {
    const startOfWeek = new Date(currentDate);
    const day = startOfWeek.getDay();
    const diff = startOfWeek.getDate() - day;
    startOfWeek.setDate(diff);

    return Array.from({ length: 7 }, (_, i) => {
      const date = new Date(startOfWeek);
      date.setDate(startOfWeek.getDate() + i);
      return date;
    });
  };

  const getCurrentTimePosition = () => {
    const hours = currentTime.getHours();
    const minutes = currentTime.getMinutes();
    if (hours < 8 || hours >= 23) return null;

    const hoursSince8AM = hours - 8;
    const totalMinutes = (hoursSince8AM * 60) + minutes;
    const pixelsPerMinute = 80 / 60; // 80px per hour
    return totalMinutes * pixelsPerMinute;
  };

  const isToday = (date: Date) => {
    const today = new Date();
    return date.toDateString() === today.toDateString();
  };

  const navigateDate = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentDate);
    if (viewMode === 'day') {
      newDate.setDate(newDate.getDate() + (direction === 'next' ? 1 : -1));
    } else {
      newDate.setDate(newDate.getDate() + (direction === 'next' ? 7 : -7));
    }
    setCurrentDate(newDate);
  };

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  const formatDateHeader = () => {
    if (viewMode === 'day') {
      return currentDate.toLocaleDateString('pt-BR', {
        month: 'long',
        day: 'numeric',
        year: 'numeric'
      });
    } else {
      const weekDays = getWeekDays();
      const startMonth = weekDays[0].toLocaleDateString('pt-BR', { month: 'long' });
      const endMonth = weekDays[6].toLocaleDateString('pt-BR', { month: 'long' });
      const year = weekDays[0].getFullYear();

      if (startMonth === endMonth) {
        return `${startMonth} ${year}`;
      }
      return `${startMonth} - ${endMonth} ${year}`;
    }
  };

  const currentTimePosition = getCurrentTimePosition();

  return (
    <div className="flex flex-col h-full w-full bg-[#09090B] text-white">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-white/5">
        <div className="flex items-center gap-4">
          <button
            onClick={goToToday}
            className="px-4 py-2 rounded-lg bg-neutral-900/60 border border-neutral-800/60 text-sm font-medium text-neutral-200 hover:bg-neutral-800/60 transition-all"
          >
            Today
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => navigateDate('prev')}
              className="p-2 rounded-lg hover:bg-neutral-900/60 transition-all"
            >
              <ChevronLeft size={20} className="text-neutral-400" />
            </button>
            <button
              onClick={() => navigateDate('next')}
              className="p-2 rounded-lg hover:bg-neutral-900/60 transition-all"
            >
              <ChevronRight size={20} className="text-neutral-400" />
            </button>
          </div>

          <h2 className="text-xl font-semibold text-neutral-200">
            {formatDateHeader()}
          </h2>
        </div>

        <div className="flex items-center gap-3">
          {/* View Toggle */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-neutral-900/60 border border-neutral-800/60">
            <button
              onClick={() => setViewMode('day')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${
                viewMode === 'day'
                  ? 'bg-neutral-800 text-neutral-200 border border-neutral-700'
                  : 'text-neutral-500 hover:text-neutral-300'
              }`}
            >
              <CalendarIcon size={16} />
              Day
            </button>
            <button
              onClick={() => setViewMode('week')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${
                viewMode === 'week'
                  ? 'bg-neutral-800 text-neutral-200 border border-neutral-700'
                  : 'text-neutral-500 hover:text-neutral-300'
              }`}
            >
              <CalendarIcon size={16} />
              Week
            </button>
          </div>

          <button className="px-4 py-2 rounded-lg bg-neutral-900/60 border border-neutral-800/60 text-sm font-medium text-neutral-200 hover:bg-neutral-800/60 transition-all">
            Connect
          </button>

          <button className="w-10 h-10 rounded-full bg-white flex items-center justify-center hover:bg-neutral-100 transition-all shadow-lg">
            <Plus size={20} className="text-black" />
          </button>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="flex-1 overflow-hidden flex flex-col">
        {viewMode === 'week' && (
          <div className="grid grid-cols-[60px_repeat(7,1fr)] border-b border-white/5">
            <div className="p-4"></div>
            {getWeekDays().map((date, i) => (
              <div
                key={i}
                className={`p-4 text-center border-l border-white/5 ${
                  isToday(date) ? 'bg-blue-500/10' : ''
                }`}
              >
                <div className="text-xs text-neutral-500 uppercase mb-1">
                  {date.toLocaleDateString('pt-BR', { weekday: 'short' })}
                </div>
                <div
                  className={`text-xl font-semibold ${
                    isToday(date)
                      ? 'bg-blue-500 text-white w-10 h-10 rounded-full mx-auto flex items-center justify-center'
                      : 'text-neutral-200'
                  }`}
                >
                  {date.getDate()}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="flex-1 overflow-y-auto custom-scrollbar-thin">
          <div className="relative">
            {/* Time slots */}
            <div className={`grid ${viewMode === 'week' ? 'grid-cols-[60px_repeat(7,1fr)]' : 'grid-cols-[60px_1fr]'}`}>
              {/* Hours column */}
              <div className="sticky left-0 bg-[#09090B] z-10">
                {hours.map((hour) => (
                  <div key={hour} className="h-20 pr-2 text-right text-xs text-neutral-500 border-b border-white/5">
                    <div className="-mt-2">
                      {hour === 0 ? '12' : hour > 12 ? hour - 12 : hour}
                      {hour >= 12 ? 'PM' : 'AM'}
                    </div>
                  </div>
                ))}
              </div>

              {/* Calendar days */}
              {viewMode === 'day' ? (
                <div className="relative border-l border-white/5">
                  {hours.map((hour) => (
                    <div
                      key={hour}
                      className="h-20 border-b border-white/5 hover:bg-white/[0.02] transition-colors cursor-pointer"
                    />
                  ))}

                  {/* Current time indicator */}
                  {isToday(currentDate) && currentTimePosition !== null && (
                    <div
                      className="absolute left-0 right-0 z-20 pointer-events-none"
                      style={{ top: `${currentTimePosition}px` }}
                    >
                      <div className="flex items-center">
                        <div className="w-3 h-3 rounded-full bg-blue-500 border-2 border-[#09090B]" />
                        <div className="flex-1 h-0.5 bg-blue-500" />
                      </div>
                    </div>
                  )}

                  {/* Tasks for the day */}
                  {getTasksForDate(currentDate).map((task, idx) => (
                    <div
                      key={task.id}
                      className="absolute left-2 right-2 bg-blue-500/20 border-l-4 border-blue-500 rounded px-2 py-1 z-10"
                      style={{
                        top: `${(9 - 8) * 80 + idx * 60}px`,
                        height: '56px',
                      }}
                    >
                      <div className="text-xs font-medium text-blue-400 truncate">
                        {task.title}
                      </div>
                      {task.description && (
                        <div className="text-xs text-neutral-400 truncate mt-0.5">
                          {task.description}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                getWeekDays().map((date, dayIdx) => (
                  <div key={dayIdx} className="relative border-l border-white/5">
                    {hours.map((hour) => (
                      <div
                        key={hour}
                        className="h-20 border-b border-white/5 hover:bg-white/[0.02] transition-colors cursor-pointer"
                      />
                    ))}

                    {/* Current time indicator for today */}
                    {isToday(date) && currentTimePosition !== null && (
                      <div
                        className="absolute left-0 right-0 z-20 pointer-events-none"
                        style={{ top: `${currentTimePosition}px` }}
                      >
                        <div className="flex items-center">
                          <div className="w-2 h-2 rounded-full bg-blue-500 border border-[#09090B]" />
                          <div className="flex-1 h-0.5 bg-blue-500" />
                        </div>
                      </div>
                    )}

                    {/* Tasks for this day */}
                    {getTasksForDate(date).map((task, idx) => (
                      <div
                        key={task.id}
                        className="absolute left-1 right-1 bg-blue-500/20 border-l-2 border-blue-500 rounded px-1 py-0.5 z-10 text-xs"
                        style={{
                          top: `${(9 - 8) * 80 + idx * 50}px`,
                          height: '46px',
                        }}
                      >
                        <div className="font-medium text-blue-400 truncate text-[10px]">
                          {task.title}
                        </div>
                      </div>
                    ))}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CalendarView;
