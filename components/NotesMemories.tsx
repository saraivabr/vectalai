import React, { useState, useEffect } from 'react';
import { Memory, getMemories, addMemory, updateMemory, deleteMemory, pinMemory } from '../utils/storage';
import { useRefresh } from '../contexts/RefreshContext';
import { Plus, Star, Globe, ChevronDown, ChevronUp, Pencil, Trash2, X } from 'lucide-react';
import Card from './UI/Card';
import Button from './UI/Button';

interface MemoryEditCardProps {
  onClose: () => void;
  onMemoryUpdated: () => void;
  memory: Memory;
  setMemoriesState: React.Dispatch<React.SetStateAction<Memory[]>>;
}

const MemoryEditCard: React.FC<MemoryEditCardProps> = ({ onClose, onMemoryUpdated, memory, setMemoriesState }) => {
  const [content, setContent] = useState(memory.content);
  const [type, setType] = useState<'note' | 'memory'>(memory.type);

  const handleUpdate = async () => {
    if (!content.trim()) return;
    if (!memory.id) return;
    await updateMemory(memory.id, { content: content.trim(), type });
    const memories = await getMemories();
    setMemoriesState(memories as Memory[]);
    onMemoryUpdated();
    onClose();
  };

  const handleDelete = async () => {
    const confirmDelete = window.confirm('Tem certeza que deseja excluir este item?');
    if (confirmDelete && memory.id) {
      await deleteMemory(memory.id);
      const memories = await getMemories();
      setMemoriesState(memories as Memory[]);
      onMemoryUpdated();
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center modal-backdrop animate-fade-in">
      <Card variant="glass" className="w-full max-w-2xl p-6 animate-scale-in border border-white/10">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold gradient-text">Editar Item</h2>
          <button onClick={onClose} className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-all">
            <X size={20} />
          </button>
        </div>

        <div className="mb-4">
          <label className="block text-sm text-gray-400 mb-2">Tipo</label>
          <div className="flex gap-2">
            <button
              onClick={() => setType('note')}
              className={`flex-1 px-4 py-2 rounded-lg transition-all ${
                type === 'note'
                  ? 'bg-purple-500/20 border border-purple-500/50 text-purple-300'
                  : 'bg-[#1F1F23] border border-white/10 text-gray-400 hover:bg-white/5'
              }`}
            >
              Note
            </button>
            <button
              onClick={() => setType('memory')}
              className={`flex-1 px-4 py-2 rounded-lg transition-all ${
                type === 'memory'
                  ? 'bg-blue-500/20 border border-blue-500/50 text-blue-300'
                  : 'bg-[#1F1F23] border border-white/10 text-gray-400 hover:bg-white/5'
              }`}
            >
              Memory
            </button>
          </div>
        </div>

        <div className="mb-4">
          <label className="block text-sm text-gray-400 mb-2">Conteúdo</label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Conteúdo..."
            rows={5}
            className="w-full p-4 rounded-xl bg-[#1F1F23] border border-white/10 text-white placeholder-gray-500 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all resize-none"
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
    </div>
  );
};

const NotesMemories: React.FC = () => {
  const [memories, setMemoriesState] = useState<Memory[]>([]);
  const [filter, setFilter] = useState<'all' | 'notes' | 'memories'>('all');
  const [showPinned, setShowPinned] = useState(true);
  const [newContent, setNewContent] = useState('');
  const [newType, setNewType] = useState<'note' | 'memory'>('note');
  const [editingMemory, setEditingMemory] = useState<Memory | null>(null);
  const { refreshKey } = useRefresh();

  useEffect(() => {
    (async () => {
      const memories = await getMemories();
      setMemoriesState(memories as Memory[]);
    })();
  }, [refreshKey]);

  const handleAddMemory = async () => {
    if (!newContent.trim()) return;
    const newMemory: Omit<Memory, 'id'> = {
      content: newContent.trim(),
      type: newType,
      createdAt: new Date().toISOString(),
      isPinned: false,
      savedByAI: false,
    };
    await addMemory(newMemory as Memory);
    const memories = await getMemories();
    setMemoriesState(memories as Memory[]);
    setNewContent('');
  };

  const handlePinToggle = async (id: string, currentPinned: boolean) => {
    await pinMemory(id, !currentPinned);
    const memories = await getMemories();
    setMemoriesState(memories as Memory[]);
  };

  const filterMemories = (items: Memory[]) => {
    if (filter === 'all') return items;
    if (filter === 'notes') return items.filter(m => m.type === 'note');
    if (filter === 'memories') return items.filter(m => m.type === 'memory');
    return items;
  };

  const groupMemoriesByDate = (memoriesToGroup: Memory[]) => {
    const groups: { [key: string]: Memory[] } = {};
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const memoriesArray: Memory[] = Array.isArray(memoriesToGroup) ? memoriesToGroup : Object.values(memoriesToGroup || {}) as Memory[];

    memoriesArray.forEach((memory: Memory) => {
      const memoryDate = new Date(memory.createdAt);
      memoryDate.setHours(0, 0, 0, 0);

      let dateKey: string;
      if (memoryDate.toDateString() === today.toDateString()) {
        dateKey = 'Today';
      } else {
        dateKey = memoryDate.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
      }

      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }
      groups[dateKey].push(memory);
    });

    return groups;
  };

  const filteredMemories = filterMemories(memories);
  const pinnedMemories = filteredMemories.filter(m => m.isPinned);
  const unpinnedMemories = filteredMemories.filter(m => !m.isPinned);

  const sortedUnpinnedGroups = Object.entries(groupMemoriesByDate(unpinnedMemories)).sort(([dateA], [dateB]) => {
    if (dateA === 'Today') return -1;
    if (dateB === 'Today') return 1;
    return new Date(dateB).getTime() - new Date(dateA).getTime();
  });

  return (
    <div className="flex flex-col h-full w-full max-w-3xl mx-auto p-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold gradient-text">Notes & Memories</h1>
          <p className="text-gray-400 mt-1">{memories.length} items</p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 mb-6">
        <button
          onClick={() => setFilter('all')}
          className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
            filter === 'all'
              ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white'
              : 'bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white'
          }`}
        >
          All
        </button>
        <button
          onClick={() => setFilter('notes')}
          className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
            filter === 'notes'
              ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white'
              : 'bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white'
          }`}
        >
          Notes
        </button>
        <button
          onClick={() => setFilter('memories')}
          className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
            filter === 'memories'
              ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white'
              : 'bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white'
          }`}
        >
          Memories
        </button>
      </div>

      {/* Add New Memory/Note */}
      <div className="mb-8">
        <div className="flex gap-2 mb-2">
          <button
            onClick={() => setNewType('note')}
            className={`px-3 py-1 rounded-lg text-xs transition-all ${
              newType === 'note'
                ? 'bg-purple-500/20 text-purple-300'
                : 'bg-white/5 text-gray-400 hover:bg-white/10'
            }`}
          >
            Note
          </button>
          <button
            onClick={() => setNewType('memory')}
            className={`px-3 py-1 rounded-lg text-xs transition-all ${
              newType === 'memory'
                ? 'bg-blue-500/20 text-blue-300'
                : 'bg-white/5 text-gray-400 hover:bg-white/10'
            }`}
          >
            Memory
          </button>
        </div>
        <div className="relative">
          <input
            type="text"
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAddMemory()}
            placeholder={`Add a new ${newType}...`}
            className="w-full p-4 pr-12 rounded-xl bg-[#18181B] border border-white/10 text-white placeholder-gray-500 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all"
          />
          <button
            onClick={handleAddMemory}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-lg text-gray-500 hover:text-white hover:bg-white/10 transition-all"
          >
            <Plus size={20} />
          </button>
        </div>
      </div>

      {/* Pinned Section */}
      {pinnedMemories.length > 0 && (
        <div className="mb-6">
          <button
            onClick={() => setShowPinned(!showPinned)}
            className="flex items-center gap-2 mb-3 text-sm font-semibold text-gray-400 hover:text-white transition-all"
          >
            {showPinned ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            <span>Pinned ({pinnedMemories.length})</span>
          </button>
          {showPinned && (
            <div className="space-y-3">
              {pinnedMemories.map((memory) => (
                <div
                  key={memory.id}
                  className="group p-4 rounded-xl bg-[#18181B] border border-yellow-500/30 hover:border-yellow-500/50 transition-all cursor-pointer"
                  onClick={() => setEditingMemory(memory)}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <p className="text-gray-200 text-sm">{memory.content}</p>
                      <div className="flex items-center gap-2 mt-2">
                        {memory.savedByAI && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-400 text-xs">
                            <Globe size={12} />
                            Saved by AI
                          </span>
                        )}
                        <span className={`px-2 py-0.5 rounded-md text-xs ${
                          memory.type === 'note'
                            ? 'bg-purple-500/10 text-purple-400'
                            : 'bg-blue-500/10 text-blue-400'
                        }`}>
                          {memory.type}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        memory.id && handlePinToggle(memory.id, memory.isPinned);
                      }}
                      className="p-1.5 rounded-lg text-yellow-500 hover:bg-yellow-500/10 transition-all"
                    >
                      <Star size={16} fill="currentColor" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Timeline by Date */}
      <div className="relative pl-8">
        {/* Timeline line */}
        <div className="absolute left-3 top-0 bottom-0 w-0.5 bg-gradient-to-b from-purple-500 via-blue-500 to-transparent"></div>

        {unpinnedMemories.length === 0 && pinnedMemories.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-purple-500/20 to-blue-500/20 flex items-center justify-center">
              <Star className="w-10 h-10 text-gray-600" />
            </div>
            <p className="text-xl font-semibold text-gray-400 mb-2">No items yet</p>
            <p className="text-gray-500">Add your first note or memory above</p>
          </div>
        ) : (
          sortedUnpinnedGroups.map(([date, dateMemories], groupIndex) => (
            <div key={date} className="mb-8 animate-slide-up" style={{ animationDelay: `${groupIndex * 0.1}s` }}>
              {/* Date header with dot */}
              <div className="relative mb-4 flex items-center">
                <div className="absolute -left-5 w-3 h-3 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 shadow-lg shadow-purple-500/50"></div>
                <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">{date}</h2>
                <span className="ml-2 px-2 py-0.5 rounded-full bg-white/5 text-xs text-gray-500">{dateMemories.length}</span>
                {date === 'Today' && (
                  <button
                    onClick={handleAddMemory}
                    className="ml-2 p-1 rounded-lg text-gray-500 hover:text-white hover:bg-white/10 transition-all"
                  >
                    <Plus size={14} />
                  </button>
                )}
              </div>

              {/* Items for this date */}
              <div className="space-y-3">
                {dateMemories.map((memory, memoryIndex) => (
                  <div
                    key={memory.id}
                    className="group relative animate-slide-up"
                    style={{ animationDelay: `${(groupIndex * 0.1) + (memoryIndex * 0.05)}s` }}
                  >
                    {/* Small dot for each item */}
                    <div className="absolute -left-[18px] top-4 w-2 h-2 rounded-full bg-gray-600 group-hover:bg-purple-500 transition-colors"></div>

                    <div
                      className="p-4 rounded-xl bg-[#18181B] border border-white/5 hover:border-white/10 transition-all duration-300 hover:-translate-y-0.5 cursor-pointer"
                      onClick={() => setEditingMemory(memory)}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1">
                          <p className="text-gray-200 text-sm">{memory.content}</p>
                          <div className="flex items-center gap-2 mt-2">
                            {memory.savedByAI && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-400 text-xs">
                                <Globe size={12} />
                                Saved by AI
                              </span>
                            )}
                            <span className={`px-2 py-0.5 rounded-md text-xs ${
                              memory.type === 'note'
                                ? 'bg-purple-500/10 text-purple-400'
                                : 'bg-blue-500/10 text-blue-400'
                            }`}>
                              {memory.type}
                            </span>
                            <span className="text-xs text-gray-600">
                              {new Date(memory.createdAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              memory.id && handlePinToggle(memory.id, memory.isPinned);
                            }}
                            className="p-1.5 rounded-lg text-gray-500 hover:text-yellow-400 hover:bg-yellow-500/10 transition-all"
                          >
                            <Star size={14} />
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

      {editingMemory && (
        <MemoryEditCard
          onClose={() => setEditingMemory(null)}
          onMemoryUpdated={() => {}}
          memory={editingMemory}
          setMemoriesState={setMemoriesState}
        />
      )}
    </div>
  );
};

export default NotesMemories;
