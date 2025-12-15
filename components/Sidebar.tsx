import React from 'react';
import { ViewMode } from '../types';
import { MessageSquare, Database, Cpu, BrainCircuit } from 'lucide-react';

interface SidebarProps {
  currentView: ViewMode;
  onViewChange: (view: ViewMode) => void;
  memoryCount: number;
}

const Sidebar: React.FC<SidebarProps> = ({ currentView, onViewChange, memoryCount }) => {
  const navItems = [
    { id: 'chat' as ViewMode, label: 'Chat Companion', icon: MessageSquare },
    { id: 'knowledge' as ViewMode, label: 'Knowledge Base', icon: Database, badge: memoryCount },
    { id: 'system' as ViewMode, label: 'System Design', icon: Cpu },
  ];

  return (
    <aside className="w-64 bg-slate-900 text-slate-100 flex flex-col h-full border-r border-slate-800 hidden md:flex">
      <div className="p-6 flex items-center gap-3 border-b border-slate-800">
        <div className="bg-indigo-500 p-2 rounded-lg">
           <BrainCircuit size={24} className="text-white" />
        </div>
        <h1 className="font-bold text-xl tracking-tight">Second Brain</h1>
      </div>

      <nav className="flex-1 py-6 px-3 space-y-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onViewChange(item.id)}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-lg transition-all duration-200 ${
                isActive 
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/20' 
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon size={20} />
                <span className="font-medium text-sm">{item.label}</span>
              </div>
              {item.badge !== undefined && (
                <span className="bg-slate-800 text-xs py-0.5 px-2 rounded-full text-slate-300">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800">
        <div className="bg-slate-800/50 rounded p-3 text-xs text-slate-500">
          <p className="font-semibold mb-1">Status: Online</p>
          <p>Model: OpenAI GPT-4o</p>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;