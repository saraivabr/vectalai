import React from 'react';
import AgentScreen from '../components/AgentScreen';

const Agent: React.FC = () => {
  return (
    <div className="h-[calc(100vh-2rem)] -mx-4 -mt-4 md:-mx-6 md:-mt-6">
      <AgentScreen />
    </div>
  );
};

export default Agent;
