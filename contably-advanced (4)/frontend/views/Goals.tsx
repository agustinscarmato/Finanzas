import React from 'react';
import { useAppContext } from '../context/AppContext';
import { calculateGoalBalance, formatMoney, formatDate } from '../utils/finance';
import { Plus, ShieldCheck, Target, Calendar } from 'lucide-react';

export const Goals: React.FC<{ setTab: (t: string) => void }> = ({ setTab }) => {
  const { goals, emergencyFund, transactions, openModal, setCurrentGoalId } = useAppContext();

  const efBalance = calculateGoalBalance(transactions, 'emergency', 'all');
  const efTarget = emergencyFund.baseExpense * emergencyFund.targetMonths;
  const efPct = efTarget > 0 ? Math.min((efBalance / efTarget) * 100, 100) : 0;
  const efCoverage = emergencyFund.baseExpense > 0 ? (efBalance / emergencyFund.baseExpense).toFixed(1) : '0.0';

  const handleGoalClick = (id: string) => {
    setCurrentGoalId(id);
    setTab('goal-detail');
  };

  return (
    <div className="animate-fade-in">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Planificador de Metas</h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm">Crea objetivos, separa el dinero y sigue tu progreso.</p>
        </div>
        <button onClick={() => openModal('goal')} className="bg-brand-50 dark:bg-brand-500/20 text-brand-600 dark:text-brand-400 px-4 py-2 rounded-xl text-sm font-bold transition-colors border border-brand-200 dark:border-transparent hover:bg-brand-100 dark:hover:bg-brand-500/30 flex items-center gap-2">
          <Plus size={18} /> Nueva Meta
        </button>
      </div>
      
      <h3 className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-4">Tu Seguridad</h3>
      <div className="mb-8">
        <div className="glass-card rounded-3xl p-6 md:p-8 cursor-pointer hover:shadow-lg transition-all border border-slate-900 dark:border-white bg-slate-900 dark:bg-white text-white dark:text-slate-900 flex flex-col md:flex-row justify-between items-start md:items-center gap-6 inverted-card" onClick={() => setTab('emergency-fund')}>
          <div className="flex items-center gap-5">
            <div className="w-14 h-14 rounded-2xl bg-brand-500 text-white flex items-center justify-center text-3xl shadow-lg shadow-brand-500/30">
              <ShieldCheck size={28} />
            </div>
            <div>
              <h3 className="text-xl md:text-2xl font-bold mb-1">Fondo de Emergencia</h3>
              <p className="text-sm text-slate-400 dark:text-slate-500">{efCoverage} meses cubiertos &bull; Objetivo: {emergencyFund.targetMonths} meses</p>
            </div>
          </div>
          <div className="w-full md:w-auto text-left md:text-right">
            <p className="text-2xl font-bold mb-2">{formatMoney(efBalance)} <span className="text-sm font-medium text-slate-500">/ {formatMoney(efTarget)}</span></p>
            <div className="w-full md:w-48 bg-slate-800 dark:bg-slate-200 rounded-full h-2 mb-1 overflow-hidden">
              <div className="bg-brand-500 h-2 rounded-full relative transition-all duration-1000" style={{ width: `${efPct}%` }}></div>
            </div>
            <p className="text-xs text-slate-400 dark:text-slate-500 font-medium">{efPct.toFixed(1)}% completado</p>
          </div>
        </div>
      </div>

      <h3 className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-4">Tus Objetivos</h3>
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {goals.map(g => {
          const currentBal = calculateGoalBalance(transactions, g.id, 'all');
          const pct = Math.min((currentBal / g.target) * 100, 100);
          return (
            <div key={g.id} className="glass-card rounded-3xl p-6 cursor-pointer hover:shadow-lg transition-all border border-slate-100 dark:border-slate-800 hover:border-brand-200 dark:hover:border-brand-500 group" onClick={() => handleGoalClick(g.id)}>
              <div className="flex justify-between items-start mb-4">
                <div className={`w-12 h-12 rounded-2xl ${g.color} text-white flex items-center justify-center text-xl shadow-sm group-hover:scale-110 transition-transform`}>
                  <Target size={24} />
                </div>
                <span className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs px-2.5 py-1 rounded-lg font-bold border border-slate-100 dark:border-slate-700">{pct.toFixed(0)}%</span>
              </div>
              <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-1 group-hover:text-brand-600 transition-colors">{g.name}</h3>
              <p className="text-xs text-slate-400 dark:text-slate-500 mb-3 flex items-center gap-1"><Calendar size={12}/> {g.deadline ? formatDate(g.deadline) : 'Sin fecha límite'} &bull; {g.type}</p>
              <p className="text-sm text-slate-500 dark:text-slate-400 font-medium mb-4">{formatMoney(currentBal)} <span className="text-slate-300 dark:text-slate-600">/</span> {formatMoney(g.target)}</p>
              <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-3 mb-2 overflow-hidden">
                <div className={`${g.color} h-3 rounded-full relative transition-all duration-1000`} style={{ width: `${pct}%` }}>
                  <div className="absolute top-0 right-0 bottom-0 left-0 bg-white/20"></div>
                </div>
              </div>
            </div>
          );
        })}
        {goals.length === 0 && <p className="text-slate-500 col-span-full text-center py-8">No tienes metas creadas.</p>}
      </div>
    </div>
  );
};
