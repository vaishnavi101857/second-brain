import React from 'react';
import { MemoryItem, MemoryType } from '../../types';
import { FileText, Mic, Globe, StickyNote, Plus, Search, Calendar } from 'lucide-react';

interface KnowledgeBaseProps {
  memories: MemoryItem[];
  onAddClick: () => void;
}

const KnowledgeBase: React.FC<KnowledgeBaseProps> = ({ memories, onAddClick }) => {
  const [searchTerm, setSearchTerm] = React.useState('');

  const filteredMemories = memories.filter(m => 
    m.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
    m.content.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getIcon = (type: MemoryType) => {
    switch (type) {
      case MemoryType.AUDIO: return <Mic size={18} className="text-purple-500" />;
      case MemoryType.WEB: return <Globe size={18} className="text-blue-500" />;
      case MemoryType.DOCUMENT: return <FileText size={18} className="text-orange-500" />;
      default: return <StickyNote size={18} className="text-yellow-500" />;
    }
  };

  return (
    <div className="flex-1 bg-slate-50 h-full flex flex-col overflow-hidden">
      {/* Header */}
      <div className="px-8 py-6 bg-white border-b border-slate-200">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-800">Knowledge Base</h2>
            <p className="text-slate-500 text-sm mt-1">Manage your ingested documents, audio, and notes.</p>
          </div>
          <button 
            onClick={onAddClick}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-lg font-medium flex items-center gap-2 transition-all shadow-sm active:scale-95"
          >
            <Plus size={18} />
            Add Source
          </button>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
          <input 
            type="text" 
            placeholder="Search your second brain..." 
            className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-indigo-100 focus:border-indigo-500 transition-all outline-none"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto p-8">
        {memories.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-slate-400">
            <div className="bg-slate-100 p-6 rounded-full mb-4">
              <FileText size={48} className="opacity-50" />
            </div>
            <p className="text-lg font-medium text-slate-600">No memories yet</p>
            <p className="max-w-xs text-center mt-2">Start by adding documents, audio recordings, or web links to build your second brain.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredMemories.map((memory) => (
              <div key={memory.id} className="bg-white p-5 rounded-xl border border-slate-200 hover:shadow-md transition-shadow group cursor-pointer flex flex-col h-64">
                <div className="flex justify-between items-start mb-3">
                  <div className="p-2 bg-slate-50 rounded-lg border border-slate-100 group-hover:bg-indigo-50 group-hover:border-indigo-100 transition-colors">
                    {getIcon(memory.type)}
                  </div>
                  <span className="text-xs font-medium text-slate-400 flex items-center gap-1 bg-slate-50 px-2 py-1 rounded">
                     <Calendar size={10} />
                     {new Date(memory.timestamp).toLocaleDateString()}
                  </span>
                </div>
                
                <h3 className="font-semibold text-slate-800 mb-2 line-clamp-1">{memory.title}</h3>
                
                <div className="flex-1 overflow-hidden relative">
                   <p className="text-slate-600 text-sm leading-relaxed whitespace-pre-line line-clamp-6">
                    {memory.content}
                   </p>
                   <div className="absolute bottom-0 left-0 right-0 h-12 bg-gradient-to-t from-white to-transparent"></div>
                </div>
                
                <div className="mt-4 pt-3 border-t border-slate-100 flex gap-2">
                   {memory.tags.map(tag => (
                     <span key={tag} className="text-[10px] bg-slate-100 text-slate-500 px-2 py-1 rounded-md font-medium uppercase tracking-wider">
                       {tag}
                     </span>
                   ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default KnowledgeBase;