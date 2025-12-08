import React, { useState, useMemo } from 'react';

interface ActivityMatrixProps {
  data?: { date: string; count: number }[];
}

interface DayData {
  date: Date;
  count: number;
  level: number;
}

const ActivityMatrix: React.FC<ActivityMatrixProps> = ({ data }) => {
  const [hoveredDay, setHoveredDay] = useState<DayData | null>(null);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });

  // Gerar dados de exemplo se não houver dados
  const generateExampleData = (): { date: string; count: number }[] => {
    const exampleData: { date: string; count: number }[] = [];
    const today = new Date();
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(today.getMonth() - 6);

    let currentDate = new Date(sixMonthsAgo);
    while (currentDate <= today) {
      const count = Math.random() < 0.3 ? 0 : Math.floor(Math.random() * 20);
      exampleData.push({
        date: currentDate.toISOString().split('T')[0],
        count,
      });
      currentDate.setDate(currentDate.getDate() + 1);
    }
    return exampleData;
  };

  const activityData = data || generateExampleData();

  // Processar dados e criar grid
  const gridData = useMemo(() => {
    const today = new Date();
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(today.getMonth() - 6);

    // Ajustar para começar na segunda-feira da semana
    const startDate = new Date(sixMonthsAgo);
    const dayOfWeek = startDate.getDay();
    const diff = dayOfWeek === 0 ? -6 : 1 - dayOfWeek; // Ajustar para segunda-feira
    startDate.setDate(startDate.getDate() + diff);

    // Criar mapa de dados
    const dataMap = new Map<string, number>();
    activityData.forEach(({ date, count }) => {
      dataMap.set(date, count);
    });

    // Encontrar máximo para calcular níveis
    const maxCount = Math.max(...activityData.map(d => d.count), 1);

    // Calcular nível (0-4) baseado na contagem
    const getLevel = (count: number): number => {
      if (count === 0) return 0;
      if (count <= maxCount * 0.25) return 1;
      if (count <= maxCount * 0.5) return 2;
      if (count <= maxCount * 0.75) return 3;
      return 4;
    };

    // Gerar grid (7 dias x ~26 semanas)
    const weeks: DayData[][] = [];
    let currentDate = new Date(startDate);

    while (currentDate <= today) {
      const week: DayData[] = [];
      for (let day = 0; day < 7; day++) {
        const dateStr = currentDate.toISOString().split('T')[0];
        const count = dataMap.get(dateStr) || 0;
        const level = getLevel(count);

        week.push({
          date: new Date(currentDate),
          count,
          level,
        });

        currentDate.setDate(currentDate.getDate() + 1);
      }
      weeks.push(week);
    }

    return weeks;
  }, [activityData]);

  // Gerar labels de meses
  const monthLabels = useMemo(() => {
    const labels: { month: string; weekIndex: number }[] = [];
    let lastMonth = -1;

    gridData.forEach((week, weekIndex) => {
      const firstDay = week[0];
      const month = firstDay.date.getMonth();

      if (month !== lastMonth && weekIndex > 0) {
        const monthNames = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
        labels.push({
          month: monthNames[month],
          weekIndex,
        });
        lastMonth = month;
      }
    });

    return labels;
  }, [gridData]);

  // Cores baseadas no nível
  const getLevelColor = (level: number): string => {
    const colors = {
      0: 'bg-white/5',
      1: 'bg-green-900/50',
      2: 'bg-green-700/70',
      3: 'bg-green-500',
      4: 'bg-green-400',
    };
    return colors[level as keyof typeof colors] || colors[0];
  };

  const formatDate = (date: Date): string => {
    const months = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
    return `${date.getDate()} de ${months[date.getMonth()]} de ${date.getFullYear()}`;
  };

  const handleMouseMove = (e: React.MouseEvent, day: DayData) => {
    setHoveredDay(day);
    setMousePosition({ x: e.clientX, y: e.clientY });
  };

  const handleMouseLeave = () => {
    setHoveredDay(null);
  };

  return (
    <div className="relative">
      {/* Tooltip */}
      {hoveredDay && (
        <div
          className="fixed z-50 px-3 py-2 bg-[#18181B] border border-white/10 rounded-lg text-sm shadow-xl pointer-events-none"
          style={{
            left: `${mousePosition.x + 10}px`,
            top: `${mousePosition.y - 40}px`,
          }}
        >
          <div className="text-white font-medium">
            {hoveredDay.count} {hoveredDay.count === 1 ? 'atividade' : 'atividades'}
          </div>
          <div className="text-gray-400 text-xs">
            {formatDate(hoveredDay.date)}
          </div>
        </div>
      )}

      {/* Grid Container */}
      <div className="inline-block">
        {/* Month Labels */}
        <div className="relative h-4 mb-2">
          {monthLabels.map(({ month, weekIndex }) => (
            <div
              key={`${month}-${weekIndex}`}
              className="absolute text-xs text-gray-400"
              style={{ left: `${weekIndex * 10 + 20}px` }}
            >
              {month}
            </div>
          ))}
        </div>

        {/* Main Grid */}
        <div className="flex gap-[2px]">
          {/* Day Labels */}
          <div className="flex flex-col gap-[2px] mr-2">
            <div className="h-2 w-8" /> {/* Espaçamento */}
            <div className="text-xs text-gray-400 h-2 flex items-center">Seg</div>
            <div className="h-2 w-8" />
            <div className="text-xs text-gray-400 h-2 flex items-center">Qua</div>
            <div className="h-2 w-8" />
            <div className="text-xs text-gray-400 h-2 flex items-center">Sex</div>
            <div className="h-2 w-8" />
          </div>

          {/* Weeks Grid */}
          {gridData.map((week, weekIndex) => (
            <div key={weekIndex} className="flex flex-col gap-[2px]">
              {week.map((day, dayIndex) => (
                <div
                  key={`${weekIndex}-${dayIndex}`}
                  className={`w-2 h-2 rounded-sm transition-all duration-200 hover:ring-1 hover:ring-white/30 cursor-pointer ${getLevelColor(day.level)}`}
                  onMouseMove={(e) => handleMouseMove(e, day)}
                  onMouseLeave={handleMouseLeave}
                />
              ))}
            </div>
          ))}
        </div>

        {/* Legend */}
        <div className="flex items-center justify-end gap-1 mt-3 text-xs text-gray-400">
          <span>Menos</span>
          {[0, 1, 2, 3, 4].map((level) => (
            <div
              key={level}
              className={`w-2 h-2 rounded-sm ${getLevelColor(level)}`}
            />
          ))}
          <span>Mais</span>
        </div>
      </div>
    </div>
  );
};

export default ActivityMatrix;
