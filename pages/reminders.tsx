import React from 'react';
import Sidebar from '../components/Sidebar';
import RemindersList from '../components/RemindersList';
import RightSidebar from '../components/RightSidebar';

const RemindersPage: React.FC = () => {
  return (
    <div className="flex h-screen bg-[#09090B]">
      <Sidebar />
      <main className="flex-1 overflow-hidden">
        <RemindersList />
      </main>
      <RightSidebar />
    </div>
  );
};

export default RemindersPage;
