import React, { useState, useEffect } from 'react';
import { Note, getNotes, addNote, updateNote, deleteNote } from '../utils/storage';
import Card from './UI/Card';
import Button from './UI/Button';
import { useRefresh } from '../contexts/RefreshContext';
import { Plus, Pencil, Copy, Trash2, ChevronDown, X } from 'lucide-react';
import dynamic from 'next/dynamic';
import 'react-quill/dist/quill.snow.css';
import { searchItems } from '../utils/search';

const ReactQuill = dynamic(() => import('react-quill'), { ssr: false });

interface NoteEditCardProps {
  onClose: () => void;
  onNoteUpdated: () => void;
  note: Note;
  setNotesState: React.Dispatch<React.SetStateAction<Note[]>>;
}

const NoteEditCard: React.FC<NoteEditCardProps> = ({ onClose, onNoteUpdated, note, setNotesState }) => {
  const [content, setContent] = useState(note.content);

  const handleUpdate = async () => {
    if (!content.trim()) return;
    if (!note.id) return;
    await updateNote(note.id, { content: content.trim() });
    const notes = await getNotes();
    setNotesState(notes as Note[]);
    onNoteUpdated();
    onClose();
  };

  const handleDelete = async () => {
    const confirmDelete = window.confirm('Tem certeza que deseja excluir esta nota?');
    if (confirmDelete && note.id) {
      await deleteNote(note.id);
      const notes = await getNotes();
      setNotesState(notes as Note[]);
      onNoteUpdated();
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center modal-backdrop animate-fade-in">
      <Card variant="glass" className="w-full max-w-2xl p-6 animate-scale-in border border-white/10">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold gradient-text">Editar Nota</h2>
          <button onClick={onClose} className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-all">
            <X size={20} />
          </button>
        </div>

        <div className="mb-4 quill-dark">
          <ReactQuill
            value={content}
            onChange={setContent}
            placeholder="Conteúdo da nota..."
            theme="snow"
          />
        </div>

        <div className="flex justify-between">
          <Button onClick={handleDelete} variant="ghost" className="text-red-400 hover:bg-red-500/10">
            <Trash2 size={18} />
            <span>Excluir</span>
          </Button>
          <div className="flex gap-2">
            <Button onClick={onClose} variant="secondary">Cancelar</Button>
            <Button onClick={handleUpdate} variant="primary" glow>Salvar</Button>
          </div>
        </div>
      </Card>

      <style jsx global>{`
        .quill-dark .ql-toolbar {
          border: 1px solid rgba(255,255,255,0.1) !important;
          border-radius: 12px 12px 0 0 !important;
          background: #1F1F23 !important;
        }
        .quill-dark .ql-container {
          border: 1px solid rgba(255,255,255,0.1) !important;
          border-top: none !important;
          border-radius: 0 0 12px 12px !important;
          background: #1F1F23 !important;
          min-height: 200px;
        }
        .quill-dark .ql-editor {
          color: #FAFAFA !important;
          font-size: 15px;
        }
        .quill-dark .ql-editor.ql-blank::before {
          color: #71717A !important;
        }
        .quill-dark .ql-stroke {
          stroke: #A1A1AA !important;
        }
        .quill-dark .ql-fill {
          fill: #A1A1AA !important;
        }
        .quill-dark .ql-picker-label {
          color: #A1A1AA !important;
        }
      `}</style>
    </div>
  );
};

const NotesTimeline: React.FC = () => {
  const [notes, setNotesState] = useState<Note[]>([]);
  const [newNoteContent, setNewNoteContent] = useState('');
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const { refreshKey } = useRefresh();

  useEffect(() => {
    (async () => {
      const notes = await getNotes();
      setNotesState(notes as Note[]);
    })();
  }, [refreshKey]);

  const handleAddNote = async () => {
    if (!newNoteContent.trim()) return;
    const newNote: Omit<Note, 'id'> = {
      content: newNoteContent.trim(),
      createdAt: new Date().toISOString(),
    };
    await addNote(newNote as Note);
    const notes = await getNotes();
    setNotesState(notes as Note[]);
    setNewNoteContent('');
  };

  const handleCopyNote = (content: string) => {
    navigator.clipboard.writeText(content.replace(/<[^>]*>/g, ''));
  };

  const handleDeleteNote = async (id: string) => {
    const confirmDelete = window.confirm('Tem certeza que deseja excluir esta nota?');
    if (confirmDelete) {
      await deleteNote(id);
      const notes = await getNotes();
      setNotesState(notes as Note[]);
    }
  };

  const groupNotesByDate = (notesToGroup: Note[]) => {
    const groups: { [key: string]: Note[] } = {};
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const notesArray: Note[] = Array.isArray(notesToGroup) ? notesToGroup : Object.values(notesToGroup || {}) as Note[];

    notesArray.forEach((note: Note) => {
      const noteDate = new Date(note.createdAt);
      noteDate.setHours(0, 0, 0, 0);

      let dateKey: string;
      if (noteDate.toDateString() === today.toDateString()) {
        dateKey = 'Hoje';
      } else {
        dateKey = noteDate.toLocaleDateString('pt-BR', { year: 'numeric', month: 'long', day: 'numeric' });
      }

      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }
      groups[dateKey].push(note);
    });

    return groups;
  };

  const sortedNoteGroups = Object.entries(groupNotesByDate(notes)).sort(([dateA], [dateB]) => {
    if (dateA === 'Hoje') return -1;
    if (dateB === 'Hoje') return 1;
    return new Date(dateB).getTime() - new Date(dateA).getTime();
  });

  return (
    <div className="flex flex-col h-full w-full max-w-3xl mx-auto p-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold gradient-text">Notas</h1>
          <p className="text-gray-400 mt-1">{notes.length} notas</p>
        </div>
      </div>

      {/* Add Note Input */}
      <div className="mb-8">
        <div className="relative">
          <input
            type="text"
            value={newNoteContent}
            onChange={(e) => setNewNoteContent(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAddNote()}
            placeholder="Adicionar uma nova nota..."
            className="w-full p-4 pr-12 rounded-xl bg-[#18181B] border border-white/10 text-white placeholder-gray-500 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all"
          />
          <button
            onClick={handleAddNote}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-lg text-gray-500 hover:text-white hover:bg-white/10 transition-all"
          >
            <Plus size={20} />
          </button>
        </div>
      </div>

      {/* Timeline */}
      <div className="relative pl-8">
        {/* Timeline line */}
        <div className="absolute left-3 top-0 bottom-0 w-0.5 bg-gradient-to-b from-purple-500 via-blue-500 to-transparent"></div>

        {notes.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-purple-500/20 to-blue-500/20 flex items-center justify-center">
              <Pencil className="w-10 h-10 text-gray-600" />
            </div>
            <p className="text-xl font-semibold text-gray-400 mb-2">Nenhuma nota ainda</p>
            <p className="text-gray-500">Adicione sua primeira nota acima</p>
          </div>
        ) : (
          sortedNoteGroups.map(([date, dateNotes], groupIndex) => (
            <div key={date} className="mb-8 animate-slide-up" style={{ animationDelay: `${groupIndex * 0.1}s` }}>
              {/* Date header with dot */}
              <div className="relative mb-4 flex items-center">
                <div className="absolute -left-5 w-3 h-3 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 shadow-lg shadow-purple-500/50"></div>
                <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">{date}</h2>
                <span className="ml-2 px-2 py-0.5 rounded-full bg-white/5 text-xs text-gray-500">{dateNotes.length}</span>
              </div>

              {/* Notes for this date */}
              <div className="space-y-3">
                {dateNotes.map((note, noteIndex) => (
                  <div
                    key={note.id}
                    className="group relative animate-slide-up"
                    style={{ animationDelay: `${(groupIndex * 0.1) + (noteIndex * 0.05)}s` }}
                  >
                    {/* Small dot for each note */}
                    <div className="absolute -left-[18px] top-4 w-2 h-2 rounded-full bg-gray-600 group-hover:bg-purple-500 transition-colors"></div>

                    <div
                      className="p-4 rounded-xl bg-[#18181B] border border-white/5 hover:border-white/10 transition-all duration-300 hover:-translate-y-0.5 cursor-pointer"
                      onClick={() => setEditingNote(note)}
                    >
                      <div
                        className="text-gray-200 text-sm prose prose-invert max-w-none"
                        dangerouslySetInnerHTML={{ __html: note.content }}
                      />

                      <div className="flex items-center justify-between mt-3 pt-3 border-t border-white/5">
                        <span className="text-xs text-gray-600">
                          {new Date(note.createdAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                        </span>

                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={(e) => { e.stopPropagation(); handleCopyNote(note.content); }}
                            className="p-1.5 rounded-lg text-gray-500 hover:text-white hover:bg-white/10 transition-all"
                          >
                            <Copy size={14} />
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); setEditingNote(note); }}
                            className="p-1.5 rounded-lg text-gray-500 hover:text-white hover:bg-white/10 transition-all"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); note.id && handleDeleteNote(note.id); }}
                            className="p-1.5 rounded-lg text-gray-500 hover:text-red-400 hover:bg-red-500/10 transition-all"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>

      {editingNote && (
        <NoteEditCard
          onClose={() => setEditingNote(null)}
          onNoteUpdated={() => {}}
          note={editingNote}
          setNotesState={setNotesState}
        />
      )}
    </div>
  );
};

export default NotesTimeline;
