import React from 'react';
import { useRouter } from 'next/router';
// import Sidebar from '../components/Sidebar'; // Removed as per user request
import TasksList from '../components/TasksList';
import Card from '../components/UI/Card';

const Tasks: React.FC = () => {
  const router = useRouter();
  const { project } = router.query;

  return (
    <div className="h-full flex items-center justify-center">
      <div className="flex items-center justify-center w-full h-full">
        <TasksList initialProjectFilter={project as string} />
      </div>
    </div>
  );
};

export default Tasks; 