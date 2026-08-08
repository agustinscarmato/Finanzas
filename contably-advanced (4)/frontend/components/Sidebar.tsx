import React from 'react';
import { LayoutDashboard, ArrowLeftRight, Handshake, Target, PiggyBank, Tags, Sun, Moon, LogOut } from 'lucide-react';

interface SidebarProps {
  currentTab: string;
  setTab: (tab: string) => void;
  theme: string;
  toggleTheme: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentTab, setTab, theme, toggleTheme }) => {
  const navItems = [
    { id: 'dashboard', label: 'Resumen', icon: LayoutDashboard },
    { id: 'transactions', label: 'Movimientos', icon: ArrowLeftRight },
    { id: 'debts', label: 'Deudas & Socios', icon: Handshake },
    { id: 'goals', label: 'Metas', icon: Target },
    { id: 'savings', label: 'Calculadora', icon: PiggyBank },
    { id: 'categories', label: 'Categorías', icon: Tags },
  ];

  return (
    <aside className="w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 hidden md:flex flex-col justify-between h-full z-20 shadow-sm transition-colors duration-300">
      <div className="overflow-y-auto no-scrollbar flex-1">
        <div className="p-6 flex items-center gap-3">
          <div className="bg-brand-500 text-white p-2 rounded-xl flex-shrink-0">
            <Target size={24} />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Conta<span className="text-brand-500">bly</span>
          </h1>
        </div>
        
        <nav className="px-4 mt-2 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left font-medium transition-colors ${
                  isActive 
                    ? 'text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-900/30' 
                    : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <Icon size={20} className="flex-shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
        <button 
          onClick={toggleTheme}
          className="w-full flex items-center justify-between px-4 py-2 text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-colors"
        >
          <span>Tema {theme === 'dark' ? 'Oscuro' : 'Claro'}</span>
          {theme === 'dark' ? <Moon size={18} /> : <Sun size={18} />}
        </button>
        
        <button className="w-full flex items-center gap-3 px-4 py-2 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-colors text-left group">
          <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center text-slate-400 flex-shrink-0 border border-slate-200 dark:border-slate-600">
            <span className="font-bold">U</span>
          </div>
          <div className="flex-1 overflow-hidden">
            <p className="text-sm font-bold text-slate-800 dark:text-slate-200 truncate">Usuario Demo</p>
            <p className="text-[10px] font-medium text-emerald-500 uppercase tracking-wide">Conectado a API</p>
          </div>
          <LogOut size={18} className="text-slate-400" />
        </button>
      </div>
    </aside>
  );
};
