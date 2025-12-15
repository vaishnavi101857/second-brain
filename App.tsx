import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import ChatInterface from './components/Chat/ChatInterface';
import KnowledgeBase from './components/Knowledge/KnowledgeBase';
import ArchitectureView from './components/System/ArchitectureView';
import IngestionModal from './components/Knowledge/IngestionModal';
import { ViewMode, MemoryItem, MemoryType } from './types';
import { Menu } from 'lucide-react';

// Mock initial data
const INITIAL_MEMORIES: MemoryItem[] = [
  {
    id: '1',
    type: MemoryType.TEXT,
    title: 'Project Phoenix Requirements',
    content: 'The Phoenix project requires a scalable architecture using Microservices. The key deadline is Q4 2024. We need to focus on high availability and fault tolerance.',
    timestamp: Date.now() - 10000000,
    tags: ['work', 'architecture']
  },
  {
    id: '2',
    type: MemoryType.TEXT,
    title: 'Meeting Notes: Marketing Sync',
    content: 'Discussed the new brand guidelines. Primary colors are Indigo and Slate. The campaign launch is scheduled for next Tuesday.',
    timestamp: Date.now() - 5000000,
    tags: ['work', 'marketing']
  }
];

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<ViewMode>('chat');
  const [memories, setMemories] = useState<MemoryItem[]>(() => {
    const saved = localStorage.getItem('sb_memories');
    return saved ? JSON.parse(saved) : INITIAL_MEMORIES;
  });
  const [isIngestionOpen, setIsIngestionOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem('sb_memories', JSON.stringify(memories));
  }, [memories]);

  const handleAddMemory = (type: MemoryType, title: string, content: string, source?: string, embedding?: number[]) => {
    const newMemory: MemoryItem = {
      id: Date.now().toString(),
      type,
      title,
      content,
      originalSource: source,
      timestamp: Date.now(),
      tags: ['new'],
      embedding
    };
    setMemories(prev => [newMemory, ...prev]);
  };

  return (
    <div className="flex h-screen bg-slate-100 font-sans text-slate-900">
      
      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-40 bg-black/50 md:hidden" onClick={() => setIsMobileMenuOpen(false)} />
      )}
      
      {/* Sidebar (Desktop + Mobile) */}
      <div className={`fixed inset-y-0 left-0 z-50 transform transition-transform duration-300 md:relative md:translate-x-0 ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <Sidebar 
          currentView={currentView} 
          onViewChange={(view) => {
            setCurrentView(view);
            setIsMobileMenuOpen(false);
          }} 
          memoryCount={memories.length}
        />
      </div>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-full w-full relative">
        {/* Mobile Header */}
        <div className="md:hidden h-14 bg-slate-900 text-white flex items-center px-4 justify-between">
          <button onClick={() => setIsMobileMenuOpen(true)}>
            <Menu size={24} />
          </button>
          <span className="font-bold">Second Brain</span>
          <div className="w-6" /> {/* Spacer */}
        </div>

        {currentView === 'chat' && (
          <ChatInterface memories={memories} />
        )}
        
        {currentView === 'knowledge' && (
          <KnowledgeBase 
            memories={memories} 
            onAddClick={() => setIsIngestionOpen(true)} 
          />
        )}

        {currentView === 'system' && (
          <ArchitectureView />
        )}

        <IngestionModal 
          isOpen={isIngestionOpen} 
          onClose={() => setIsIngestionOpen(false)}
          onAddMemory={handleAddMemory}
        />
      </main>
    </div>
  );
};

export default App;