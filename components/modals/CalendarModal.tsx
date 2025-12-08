import React from 'react';
import { X } from 'lucide-react';
import CalendarView from '../CalendarView';

interface CalendarModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const CalendarModal: React.FC<CalendarModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="h-full w-full flex flex-col">
        {/* Close button */}
        <div className="absolute top-4 right-4 z-[60]">
          <button
            onClick={onClose}
            className="p-3 rounded-lg bg-neutral-900/90 border border-neutral-800/60 text-neutral-400 hover:text-white hover:bg-neutral-800/90 transition-all shadow-lg"
          >
            <X size={20} />
          </button>
        </div>

        {/* Calendar View */}
        <div className="h-full w-full animate-scale-in">
          <CalendarView onClose={onClose} />
        </div>
      </div>
    </div>
  );
};

export default CalendarModal;
