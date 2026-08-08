import React, { useState, useEffect, useRef } from 'react';
import { useAppContext } from '../context/AppContext';
import { PieChart, LayoutDashboard, ArrowLeftRight, Handshake, Target, PiggyBank, Tags, Sun, Moon, Monitor, User, Plus, LogOut, LogIn, UserPlus, Lightbulb, Bot, Rocket, LineChart, Crown, Menu } from 'lucide-react';

interface LayoutProps {
  currentTab: string;
  setTab: (tab: string) => void;
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ currentTab, setTab, children }) => {
  const { theme, setTheme, entities, goals, openModal, setCurrentEntityId, setCurrentGoalId, user, userProfile, logout, showToast } = useAppContext();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const navItems = [
    { id: 'dashboard', label: 'Resumen', icon: LayoutDashboard },
    { id: 'transactions', label: 'Movimientos', icon: ArrowLeftRight },
    { id: 'investments', label: 'Inversiones', icon: LineChart },
    { id: 'debts', label: 'Deudas & Socios', icon: Handshake, subItems: entities.map(e => ({ id: `entity-${e.id}`, label: e.name, parent: 'debts' })) },
    { id: 'goals', label: 'Metas', icon: Target, subItems: [{ id: 'emergency-fund', label: 'Fondo de Emergencia', parent: 'goals' }, ...goals.map(g => ({ id: `goal-${g.id}`, label: g.name, parent: 'goals' }))] },
    { id: 'savings', label: 'Calculadora', icon: PiggyBank },
    { id: 'tips', label: 'Tips de Ahorro', icon: Lightbulb },
    { id: 'chatbot', label: 'Asistente IA', icon: Bot },
    { id: 'categories', label: 'Categorías', icon: Tags },
  ];

  const handleNavClick = (id: string) => {
    setMobileMenuOpen(false);
    if (id === 'investments') {
      showToast('Módulo en Mantenimiento: La función de Inversiones en tiempo real está temporalmente inhabilitada. Estará disponible próximamente.');
      return;
    }

    if (id.startsWith('entity-')) {
      setCurrentEntityId(id.replace('entity-', ''));
      setTab('entity-detail');
    } else if (id.startsWith('goal-')) {
      setCurrentGoalId(id.replace('goal-', ''));
      setTab('goal-detail');
    } else if (id === 'emergency-fund') {
      setTab('emergency-fund');
    } else {
      setTab(id);
    }
  };

  return (
    <div className="text-slate-800 dark:text-slate-200 h-screen flex overflow-hidden w-full">
      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-30 md:hidden" onClick={() => setMobileMenuOpen(false)}></div>
      )}

      {/* Sidebar */}
      <aside className={`fixed md:static inset-y-0 left-0 z-40 w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between h-full shadow-xl md:shadow-sm transition-transform duration-300 ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
        <div className="overflow-y-auto no-scrollbar flex-1">
          <div className="p-6">
            <button onClick={() => handleNavClick('dashboard')} className="flex items-center gap-3 text-left hover:opacity-80 transition-opacity w-full focus:outline-none">
              <div className="bg-brand-500 text-white p-2 rounded-xl flex-shrink-0">
                <PieChart size={24} />
              </div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">Conta<span className="text-brand-500">bly</span></h1>
            </button>
          </div>
          
          <nav className="px-4 mt-2 space-y-1">
            {navItems.map(item => {
              const Icon = item.icon;
              const isActive = currentTab === item.id || (item.subItems && item.subItems.some(sub => currentTab === sub.id || (currentTab === 'entity-detail' && item.id === 'debts') || (currentTab === 'goal-detail' && item.id === 'goals')));
              return (
                <div key={item.id}>
                  <button
                    onClick={() => handleNavClick(item.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-left font-medium transition-colors ${isActive ? 'text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-900/30' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
                  >
                    <Icon size={20} className="flex-shrink-0" />
                    <span>{item.label}</span>
                  </button>
                  {item.subItems && (
                    <div className="pl-4 pr-2">
                      <ul className="border-l-2 border-slate-100 dark:border-slate-800 ml-4 mt-1 mb-2 space-y-1">
                        {item.subItems.map(sub => (
                          <li key={sub.id}>
                            <button onClick={() => handleNavClick(sub.id)} className="w-full text-left px-2 py-1.5 rounded-lg text-sm text-slate-500 dark:text-slate-400 hover:text-brand-600 dark:hover:text-brand-400 hover:bg-brand-50 dark:hover:bg-slate-800 truncate transition-colors">
                              {sub.label}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
        </div>
        
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 relative" ref={menuRef}>
          {!user?.isPremium && (
            <button onClick={() => { openModal('premium'); setMobileMenuOpen(false); }} className="w-full mb-4 bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600 text-white px-4 py-3 rounded-xl font-bold transition-all shadow-md flex items-center justify-center gap-2">
              <Crown size={18} /> Pasate a Premium
            </button>
          )}

          {menuOpen && (
            <div className="absolute bottom-full left-4 mb-2 w-56 bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-700 overflow-hidden z-50">
              {!user?.isPremium && (
                <div className="p-2 border-b border-slate-100 dark:border-slate-700">
                  <button onClick={() => { openModal('premium'); setMenuOpen(false); setMobileMenuOpen(false); }} className="w-full text-left px-3 py-2 text-sm font-bold text-amber-600 dark:text-amber-500 hover:bg-amber-50 dark:hover:bg-slate-700 rounded-lg flex items-center gap-2 transition-colors">
                    <Crown size={18} /> Pasate a Premium ($1.500/mes)
                  </button>
                </div>
              )}
              {userProfile.completedOnboarding && (
                <div className="p-2 border-b border-slate-100 dark:border-slate-700">
                  <button onClick={() => { setTab('onboarding'); setMenuOpen(false); setMobileMenuOpen(false); }} className="w-full text-left px-3 py-2 text-sm font-bold text-brand-600 dark:text-brand-400 hover:bg-brand-50 dark:hover:bg-slate-700 rounded-lg flex items-center gap-2 transition-colors">
                    <Rocket size={18} /> Mi Plan de Inversión
                  </button>
                </div>
              )}
              <div className="p-2 border-b border-slate-100 dark:border-slate-700">
                <p className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Apariencia</p>
                <button onClick={() => { setTheme('light'); setMenuOpen(false); }} className="w-full text-left px-3 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg flex justify-between items-center">Claro <Sun size={16}/></button>
                <button onClick={() => { setTheme('dark'); setMenuOpen(false); }} className="w-full text-left px-3 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg flex justify-between items-center">Oscuro <Moon size={16}/></button>
                <button onClick={() => { setTheme('auto'); setMenuOpen(false); }} className="w-full text-left px-3 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg flex justify-between items-center">Auto <Monitor size={16}/></button>
              </div>
              <div className="p-2">
                {user ? (
                  <button onClick={() => { logout(); setMenuOpen(false); setMobileMenuOpen(false); }} className="w-full text-left px-3 py-2 text-sm font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-slate-700 rounded-lg flex items-center gap-2 transition-colors">
                    <LogOut size={18} /> Cerrar Sesión
                  </button>
                ) : (
                  <>
                    <button onClick={() => { openModal('auth', { mode: 'login' }); setMenuOpen(false); setMobileMenuOpen(false); }} className="w-full text-left px-3 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg flex items-center gap-2 transition-colors">
                      <LogIn size={18} /> Iniciar Sesión
                    </button>
                    <button onClick={() => { openModal('auth', { mode: 'register' }); setMenuOpen(false); setMobileMenuOpen(false); }} className="w-full text-left px-3 py-2 text-sm font-bold text-brand-600 dark:text-brand-400 hover:bg-brand-50 dark:hover:bg-slate-700 rounded-lg flex items-center gap-2 transition-colors">
                      <UserPlus size={18} /> Crear Cuenta
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
          <button onClick={() => setMenuOpen(!menuOpen)} className="w-full flex items-center gap-3 px-4 py-2 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-colors text-left">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 border ${user ? 'bg-brand-100 text-brand-600 border-brand-200 dark:bg-brand-900/30 dark:border-brand-800' : 'bg-slate-100 dark:bg-slate-700 text-slate-400 border-slate-200 dark:border-slate-600'}`}>
              <User size={20} />
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="text-sm font-bold text-slate-800 dark:text-slate-200 truncate">{user ? user.email.split('@')[0] : 'Modo Invitado'}</p>
              {user?.isPremium ? (
                <p className="text-[10px] font-bold text-amber-500 uppercase tracking-wide flex items-center gap-1"><Crown size={10}/> Usuario Premium</p>
              ) : (
                <p className={`text-[10px] font-medium uppercase tracking-wide ${user ? 'text-emerald-500' : 'text-slate-400'}`}>{user ? 'Guardado en Nube' : 'Guardado Local'}</p>
              )}
            </div>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 h-full overflow-y-auto no-scrollbar relative pb-24 md:pb-0">
        <header className="md:hidden bg-white/80 dark:bg-slate-900/80 backdrop-blur-md sticky top-0 z-20 border-b border-slate-200 dark:border-slate-800 px-6 py-4 flex justify-between items-center">
          <button onClick={() => handleNavClick('dashboard')} className="flex items-center gap-2 text-left hover:opacity-80 transition-opacity focus:outline-none">
            <div className="bg-brand-500 text-white p-1.5 rounded-lg"><PieChart size={18} /></div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">Contably</h1>
          </button>
          <div className="flex items-center gap-3">
            {!user?.isPremium && (
              <button onClick={() => openModal('premium')} className="bg-gradient-to-r from-amber-400 to-orange-500 text-white p-1.5 rounded-lg shadow-md">
                <Crown size={18} />
              </button>
            )}
            <button onClick={() => setMobileMenuOpen(true)} className="text-slate-500 dark:text-slate-400 p-1">
              <Menu size={24} />
            </button>
          </div>
        </header>
        <div className="p-4 md:p-8 max-w-6xl mx-auto">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 w-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 flex justify-around p-2 z-30 pb-6">
        <button onClick={() => handleNavClick('dashboard')} className={`flex flex-col items-center p-2 ${currentTab === 'dashboard' ? 'text-brand-600 dark:text-brand-400' : 'text-slate-400'}`}>
          <LayoutDashboard size={24} className="mb-1" />
          <span className="text-[10px] font-medium">Inicio</span>
        </button>
        <button onClick={() => handleNavClick('transactions')} className={`flex flex-col items-center p-2 ${currentTab === 'transactions' ? 'text-brand-600 dark:text-brand-400' : 'text-slate-400'}`}>
          <ArrowLeftRight size={24} className="mb-1" />
          <span className="text-[10px] font-medium">Movs</span>
        </button>
        <div className="relative -top-5">
          <button onClick={() => openModal('transaction', { type: 'expense' })} className="bg-brand-500 text-white w-14 h-14 rounded-full flex items-center justify-center shadow-lg shadow-brand-500/30 border-4 border-white dark:border-slate-900">
            <Plus size={24} />
          </button>
        </div>
        <button onClick={() => handleNavClick('chatbot')} className={`flex flex-col items-center p-2 ${currentTab === 'chatbot' ? 'text-brand-600 dark:text-brand-400' : 'text-slate-400'}`}>
          <Bot size={24} className="mb-1" />
          <span className="text-[10px] font-medium">IA</span>
        </button>
        <button onClick={() => handleNavClick('goals')} className={`flex flex-col items-center p-2 ${currentTab === 'goals' || currentTab === 'goal-detail' || currentTab === 'emergency-fund' ? 'text-brand-600 dark:text-brand-400' : 'text-slate-400'}`}>
          <Target size={24} className="mb-1" />
          <span className="text-[10px] font-medium">Metas</span>
        </button>
      </nav>
    </div>
  );
};
