import React from 'react';
import Sidebar from '../components/Sidebar';
import TeamsList from '../components/TeamsList';
import RightSidebar from '../components/RightSidebar';

const TeamsPage: React.FC = () => {
  return (
    <div className="flex h-screen bg-[#09090B]">
      <Sidebar />
      <main className="flex-1 overflow-hidden">
        <TeamsList />
      </main>
      <RightSidebar />
    </div>
  );
};

export default TeamsPage;
