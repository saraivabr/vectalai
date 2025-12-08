import React from 'react';
import Sidebar from '../components/Sidebar';
import HabitsList from '../components/HabitsList';
import RightSidebar from '../components/RightSidebar';

const HabitsPage: React.FC = () => {
  return (
    <div className="flex h-screen bg-[#09090B]">
      <Sidebar />
      <main className="flex-1 overflow-hidden">
        <HabitsList />
      </main>
      <RightSidebar />
    </div>
  );
};

export default HabitsPage;
