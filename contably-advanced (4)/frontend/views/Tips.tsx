import React, { useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { expandTransactionsForPeriod, formatMoney } from '../utils/finance';
import { Lightbulb, CheckCircle, TrendingDown } from 'lucide-react';
import { Tip } from '../types';

const TIPS_DB: Tip[] = [
  { id: 't1', title: 'Regla de los 30 días', description: 'Si quieres comprar algo no esencial, espera 30 días. Si aún lo quieres, cómpralo.', category: 'Hábitos', difficulty: 'Media', targetCategory: null, savingsPct: 0 },
  { id: 't2', title: 'Reducir Delivery', description: 'Cocinar en casa reduce drásticamente los gastos de alimentación.', category: 'Gastos', difficulty: 'Fácil', targetCategory: 'Delivery', savingsPct: 0.5 },
  { id: 't3', title: 'Auditoría de Suscripciones', description: 'Cancela servicios de streaming que no usaste en el último mes.', category: 'Gastos', difficulty: 'Fácil', targetCategory: 'Suscripciones', savingsPct: 0.3 },
  { id: 't4', title: 'Salidas Inteligentes', description: 'Aprovecha promociones bancarias o happy hours para tus salidas.', category: 'Ocio', difficulty: 'Media', targetCategory: 'Ocio', savingsPct: 0.2 },
  { id: 't5', title: 'Pagar Tarjeta al 100%', description: 'Evita pagar el mínimo de la tarjeta para no generar intereses altísimos.', category: 'Hábitos', difficulty: 'Avanzada', targetCategory: null, savingsPct: 0 },
];

export const Tips: React.FC = () => {
  const { transactions, filterDate, activeTips, toggleTip } = useAppContext();
  const [filterCat, setFilterCat] = useState('Todos');

  const expandedTxs = expandTransactionsForPeriod(transactions, filterDate);

  const calculateImpact = (tip: Tip) => {
    if (!tip.targetCategory || tip.savingsPct === 0) return null;
    
    const catTxs = expandedTxs.filter(t => t.category === tip.targetCategory && t.type === 'expense');
    const totalSpent = catTxs.reduce((sum, tx) => sum + tx.amount, 0);
    
    if (!Number.isFinite(totalSpent) || totalSpent === 0) return 0;
    
    // Limit the impact to a reasonable maximum to prevent UI overflow
    const impact = Math.min(totalSpent * tip.savingsPct, 999999999);
    return impact;
  };

  const filteredTips = filterCat === 'Todos' ? TIPS_DB : TIPS_DB.filter(t => t.category === filterCat);
  const progressPct = (activeTips.length / TIPS_DB.length) * 100;

  return (
    <div className="animate-fade-in">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Biblioteca de Tips</h2>
        <p className="text-slate-500 dark:text-slate-400 text-sm">Consejos prácticos con impacto real en tu presupuesto.</p>
      </div>

      <div className="glass-card rounded-3xl p-6 mb-8">
        <div className="flex justify-between items-end mb-2">
          <p className="text-sm font-bold text-slate-700 dark:text-slate-300">Progreso de Hábitos</p>
          <p className="text-sm font-bold text-brand-600 dark:text-brand-400">{activeTips.length} de {TIPS_DB.length} en práctica</p>
        </div>
        <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-3 overflow-hidden">
          <div className="bg-brand-500 h-3 rounded-full transition-all duration-1000" style={{ width: `${progressPct}%` }}></div>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto no-scrollbar mb-6 pb-2">
        {['Todos', 'Gastos', 'Hábitos', 'Ocio'].map(cat => (
          <button 
            key={cat} 
            onClick={() => setFilterCat(cat)}
            className={`px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap transition-colors ${filterCat === cat ? 'bg-slate-800 text-white dark:bg-white dark:text-slate-900' : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'}`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {filteredTips.map(tip => {
          const isActive = activeTips.includes(tip.id);
          const impact = calculateImpact(tip);

          return (
            <div key={tip.id} className={`glass-card rounded-3xl p-6 border-2 transition-all ${isActive ? 'border-brand-500' : 'border-transparent'}`}>
              <div className="flex justify-between items-start mb-4">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isActive ? 'bg-brand-500 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'}`}>
                  <Lightbulb size={20} />
                </div>
                <span className="text-xs font-bold px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                  {tip.difficulty}
                </span>
              </div>
              
              <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-2">{tip.title}</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">{tip.description}</p>
              
              {impact !== null && (
                <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800 rounded-xl p-3 mb-4 flex items-center gap-3">
                  <TrendingDown className="text-emerald-500" size={20} />
                  <div className="overflow-hidden">
                    <p className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase">Impacto Estimado</p>
                    <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300 truncate">
                      {impact > 0 ? `Ahorrarías ${formatMoney(impact)} / mes` : 'No tienes gastos en esta categoría este mes.'}
                    </p>
                  </div>
                </div>
              )}

              <button 
                onClick={() => toggleTip(tip.id)}
                className={`w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-colors ${isActive ? 'bg-brand-50 text-brand-600 dark:bg-brand-900/30 dark:text-brand-400' : 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 hover:opacity-90'}`}
              >
                {isActive ? <><CheckCircle size={18} /> En práctica</> : 'Poner en práctica'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
