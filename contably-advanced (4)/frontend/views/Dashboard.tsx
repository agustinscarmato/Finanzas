import React from 'react';
import { useAppContext } from '../context/AppContext';
import { calculateCurrentBalance, expandTransactionsForPeriod, formatMoney, formatDate, calculateGoalBalance } from '../utils/finance';
import { TrendingUp, TrendingDown, ArrowUpRight, ArrowDownLeft, ArrowLeftRight, RefreshCw, Rocket } from 'lucide-react';

export const Dashboard: React.FC<{ setTab: (t: string) => void }> = ({ setTab }) => {
  const { transactions, goals, filterDate, setFilterDate, userProfile } = useAppContext();

  const isAll = filterDate === 'all';
  const expandedTxs = expandTransactionsForPeriod(transactions, filterDate);
  
  let incMes = 0; let expMes = 0;
  expandedTxs.forEach(tx => {
    if (tx.type === 'income') incMes += tx.amount;
    if (tx.type === 'expense') expMes += tx.amount;
  });

  let netDebt = 0;
  const expandedForDebts = expandTransactionsForPeriod(transactions, 'all');
  expandedForDebts.forEach(tx => {
    if (tx.type === 'debt_given') netDebt += tx.amount;
    if (tx.type === 'debt_taken') netDebt -= tx.amount;
  });

  const balance = calculateCurrentBalance(transactions, filterDate);
  const savings = incMes - expMes;
  const recentTxs = [...expandedTxs].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4);

  return (
    <div className="animate-fade-in">
      {!userProfile.completedOnboarding && (
        <div className="glass-card rounded-3xl p-6 mb-8 bg-gradient-to-r from-brand-500 to-purple-600 text-white shadow-lg flex flex-col md:flex-row items-center justify-between gap-4 border-0">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center flex-shrink-0">
              <Rocket size={24} className="text-white" />
            </div>
            <div>
              <h3 className="text-xl font-bold mb-1">¿No sabés por dónde empezar?</h3>
              <p className="text-sm opacity-90">Configurá tu perfil financiero en 7 pasos y creá tu plan de inversión a medida.</p>
            </div>
          </div>
          <button onClick={() => setTab('onboarding')} className="w-full md:w-auto bg-white text-brand-600 px-6 py-3 rounded-xl font-bold hover:bg-slate-50 transition-colors whitespace-nowrap shadow-sm">
            Abrir la guía
          </button>
        </div>
      )}

      <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <p className="text-slate-500 dark:text-slate-400 text-sm font-medium">Balance Total (Liquidez)</p>
            <div className="flex bg-slate-100 dark:bg-slate-800 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700">
              <input type="month" value={isAll ? '' : filterDate} onChange={e => setFilterDate(e.target.value || 'all')} className="bg-transparent border-none text-xs px-2 py-1 text-slate-600 dark:text-slate-300 outline-none cursor-pointer font-medium" />
              <button onClick={() => setFilterDate('all')} className="bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-300 px-2 py-1 text-xs font-bold border-l border-slate-200 dark:border-slate-700 transition-colors">Historial</button>
            </div>
          </div>
          <h2 className="text-4xl md:text-5xl font-bold tracking-tight text-slate-900 dark:text-white">{formatMoney(balance)}</h2>
        </div>
        <div className="flex gap-4 w-full md:w-auto">
          <div className="glass-card p-4 rounded-2xl flex-1 md:flex-none">
            <p className="text-slate-500 dark:text-slate-400 text-xs font-medium mb-1">{isAll ? 'Ahorro (Total)' : 'Ahorro del Mes'}</p>
            <p className={`text-xl font-semibold ${savings >= 0 ? 'text-emerald-500' : 'text-rose-500 dark:text-rose-400'}`}>
              {savings >= 0 ? '+' : ''}{formatMoney(savings)}
            </p>
          </div>
          <div className="glass-card p-4 rounded-2xl flex-1 md:flex-none cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50" onClick={() => setTab('debts')}>
            <p className="text-slate-500 dark:text-slate-400 text-xs font-medium mb-1">{netDebt >= 0 ? 'A mi favor' : 'Deuda total'}</p>
            <p className={`text-xl font-semibold ${netDebt >= 0 ? (netDebt === 0 ? 'text-slate-800 dark:text-white' : 'text-blue-500 dark:text-blue-400') : 'text-purple-500 dark:text-purple-400'}`}>
              {formatMoney(Math.abs(netDebt))}
            </p>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="glass-card rounded-2xl p-5 border-l-4 border-emerald-500">
              <div className="flex justify-between items-center mb-2">
                <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">{isAll ? 'Ingresos (Total)' : 'Ingresos (Mes)'}</p>
                <TrendingUp className="text-emerald-500" size={20} />
              </div>
              <p className="text-2xl font-bold text-slate-800 dark:text-white">{formatMoney(incMes)}</p>
            </div>
            <div className="glass-card rounded-2xl p-5 border-l-4 border-rose-500">
              <div className="flex justify-between items-center mb-2">
                <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">{isAll ? 'Gastos (Total)' : 'Gastos (Mes)'}</p>
                <TrendingDown className="text-rose-500" size={20} />
              </div>
              <p className="text-2xl font-bold text-slate-800 dark:text-white">{formatMoney(expMes)}</p>
            </div>
          </div>

          <div className="glass-card rounded-3xl p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-slate-800 dark:text-white">Últimos Movimientos</h3>
              <button onClick={() => setTab('transactions')} className="text-sm text-brand-600 dark:text-brand-400 hover:underline font-medium">Ver todos</button>
            </div>
            <div className="space-y-3">
              {recentTxs.map(tx => {
                let icon, colorClass, sign;
                if (tx.type === 'income') { icon = <ArrowDownLeft size={20}/>; colorClass = 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'; sign = '+'; }
                else if (tx.type === 'expense') { icon = <ArrowUpRight size={20}/>; colorClass = 'bg-rose-50 dark:bg-rose-500/20 text-rose-600 dark:text-rose-400'; sign = '-'; }
                else if (tx.type === 'debt_given') { icon = <ArrowUpRight size={20}/>; colorClass = 'bg-blue-50 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400'; sign = '-'; }
                else if (tx.type === 'debt_taken') { icon = <ArrowDownLeft size={20}/>; colorClass = 'bg-purple-50 dark:bg-purple-500/20 text-purple-600 dark:text-purple-400'; sign = '+'; }
                else { icon = <ArrowLeftRight size={20}/>; colorClass = 'bg-amber-50 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400'; sign = tx.type === 'transfer_out' ? '+' : '-'; }
                
                return (
                  <div key={tx.id + tx.date} className="flex justify-between items-center py-2 border-b border-slate-50 dark:border-slate-800/50 last:border-0">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${colorClass}`}>{icon}</div>
                      <div>
                        <p className="text-sm font-semibold text-slate-800 dark:text-white flex items-center gap-1">
                          {tx.desc} {(tx.isRecurring || tx.isVirtual) && <RefreshCw size={12} className="text-brand-500" />}
                        </p>
                        <p className="text-xs text-slate-400 dark:text-slate-500">{formatDate(tx.date)} &bull; {tx.category || 'Movimiento'}</p>
                      </div>
                    </div>
                    <span className={`font-semibold text-sm ${tx.type.includes('income') || tx.type === 'debt_taken' || tx.type === 'transfer_out' ? 'text-slate-800 dark:text-white' : 'text-slate-500 dark:text-slate-400'}`}>
                      {sign}{formatMoney(tx.amount)}
                    </span>
                  </div>
                );
              })}
              {recentTxs.length === 0 && <p className="text-sm text-slate-400 text-center">No hay movimientos recientes.</p>}
            </div>
          </div>
        </div>

        <div className="glass-card rounded-3xl p-6 flex flex-col h-full">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-semibold text-slate-800 dark:text-white">Tus Metas</h3>
            <button onClick={() => setTab('goals')} className="text-brand-500 hover:bg-brand-50 dark:hover:bg-slate-800 p-1.5 rounded-lg transition-colors"><ArrowUpRight size={20}/></button>
          </div>
          <div className="space-y-5 flex-1">
            {goals.slice(0, 3).map(g => {
              const currentBal = calculateGoalBalance(transactions, g.id, 'all');
              const pct = Math.min((currentBal / g.target) * 100, 100);
              return (
                <div key={g.id} className="cursor-pointer group" onClick={() => setTab('goals')}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="font-semibold text-slate-700 dark:text-slate-200 group-hover:text-brand-600 transition-colors">{g.name}</span>
                    <span className="text-slate-500 dark:text-slate-400 font-medium">{pct.toFixed(0)}%</span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2">
                    <div className={`${g.color} h-2 rounded-full transition-all duration-500`} style={{ width: `${pct}%` }}></div>
                  </div>
                </div>
              );
            })}
            {goals.length === 0 && <p className="text-sm text-slate-400 text-center">No hay metas activas.</p>}
          </div>
          <button onClick={() => setTab('goals')} className="w-full mt-6 py-2 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-xl text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
            Planificador de Metas
          </button>
        </div>
      </div>
    </div>
  );
};
