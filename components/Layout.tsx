import React from 'react';
import { MessageSquare, Mic, Image, Palette, Volume2, Sparkles, Activity, Code } from 'lucide-react';
import { AppMode } from '../types';

interface LayoutProps {
  currentMode: AppMode;
  setMode: (mode: AppMode) => void;
  children: React.ReactNode;
}

const NavItem = ({ 
  active, 
  onClick, 
  icon: Icon, 
  label 
}: { 
  active: boolean; 
  onClick: () => void; 
  icon: any; 
  label: string; 
}) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center gap-3 px-4 py-3 transition-colors rounded-lg mb-1 ${
      active 
        ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30' 
        : 'text-gray-400 hover:bg-gray-800 hover:text-gray-200'
    }`}
  >
    <Icon size={20} />
    <span className="font-medium text-sm">{label}</span>
  </button>
);

const Layout: React.FC<LayoutProps> = ({ currentMode, setMode, children }) => {
  return (
    <div className="flex h-screen bg-gray-950 text-gray-100 font-sans">
      {/* Sidebar */}
      <div className="w-64 border-r border-gray-800 flex flex-col p-4 bg-gray-900/50 backdrop-blur-md">
        <div className="flex items-center gap-2 mb-8 px-2 mt-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
            <Sparkles className="text-white w-5 h-5" />
          </div>
          <span className="font-bold text-lg tracking-tight">Omni-Suite</span>
        </div>

        <nav className="flex-1 overflow-y-auto">
          <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3 px-2">Workspace</div>
          <NavItem 
            active={currentMode === AppMode.CHAT} 
            onClick={() => setMode(AppMode.CHAT)} 
            icon={MessageSquare} 
            label="Chat & Analyze" 
          />
          <NavItem 
            active={currentMode === AppMode.LIVE} 
            onClick={() => setMode(AppMode.LIVE)} 
            icon={Mic} 
            label="Live Voice" 
          />
          
          <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3 mt-6 px-2">Creative Studio</div>
          <NavItem 
            active={currentMode === AppMode.IMAGE_GEN} 
            onClick={() => setMode(AppMode.IMAGE_GEN)} 
            icon={Image} 
            label="Generate Images" 
          />
          <NavItem 
            active={currentMode === AppMode.IMAGE_EDIT} 
            onClick={() => setMode(AppMode.IMAGE_EDIT)} 
            icon={Palette} 
            label="Edit Images" 
          />
          <NavItem 
            active={currentMode === AppMode.TTS} 
            onClick={() => setMode(AppMode.TTS)} 
            icon={Volume2} 
            label="Text to Speech" 
          />
           <NavItem 
            active={currentMode === AppMode.CODE_BUILDER} 
            onClick={() => setMode(AppMode.CODE_BUILDER)} 
            icon={Code} 
            label="Web Studio" 
          />
        </nav>

        <div className="mt-auto px-2 pt-4 border-t border-gray-800">
           <div className="flex items-center gap-2 text-xs text-gray-500">
             <Activity size={14} />
             <span>System Online</span>
           </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 overflow-hidden relative">
        {children}
      </main>
    </div>
  );
};

export default Layout;