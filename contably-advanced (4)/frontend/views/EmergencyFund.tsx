import React from 'react';
import { useAppContext } from '../context/AppContext';
import { calculateGoalBalance, expandTransactionsForPeriod, formatMoney, formatDate, getMonthlySavingsCapacity } from '../utils/finance';
import { ArrowLeft, ShieldCheck, Plus, Minus, RefreshCw, Edit2 } from 'lucide-react';

export const EmergencyFund: React.FC<{ setTab: (t: string) => void }> = ({ setTab }) => {
  const { emergencyFund, updateEmergencyFund, transactions, filterDate, openModal, handleEditTransaction } = useAppContext();

  const balance = calculateGoalBalance(transactions, 'emergency', 'all');
  
  let calculatedBaseExpense = emergencyFund.baseExpense;
  if (emergencyFund.useRealBaseExpense) {
    const expandedTxs = expandTransactionsForPeriod(transactions, filterDate);
    let fixedExp = 0;
    expandedTxs.forEach(tx => {
      if (tx.type === 'expense' && (tx.isRecurring || tx.isVirtual)) fixedExp += tx.amount;
    });
    calculatedBaseExpense = fixedExp;
  }

  const target = calculatedBaseExpense * emergencyFund.targetMonths;
  const coverageMonths = calculatedBaseExpense > 0 ? (balance / calculatedBaseExpense) : 0;
  const pctOfTarget = target > 0 ? Math.min((balance / target) * 100, 100) : 0;
  const missing = Math.max(0, target - balance);

  let effectiveContrib = 0;
  if (emergencyFund.contribType === 'pct' && emergencyFund.autoContribPct > 0) {
    effectiveContrib = getMonthlySavingsCapacity(transactions, filterDate) * (emergencyFund.autoContribPct / 100);
  } else if (emergencyFund.autoContrib && emergencyFund.autoContrib > 0) {
    effectiveContrib = emergencyFund.autoContrib;
  }

  const projectedPct = target > 0 ? (effectiveContrib / target) * 100 : 0;

  const handleConfigChange = (updates: Partial<typeof emergencyFund>) => {
    updateEmergencyFund({ ...emergencyFund, ...updates });
  };

  const renderProjection = () => {
    if (missing <= 0 && target > 0) {
      return <div className="col-span-2 bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 p-3 rounded-xl border border-emerald-500/30 text-sm text-center font-bold">¡Fondo de Emergencia completado!</div>;
    } else if (effectiveContrib > 0 && missing > 0) {
      const monthsNeeded = Math.ceil(missing / effectiveContrib);
      const projDate = new Date();
      projDate.setMonth(projDate.getMonth() + monthsNeeded);
      const monthNames = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
      
      return (
        <>
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 mb-1">Ahorro Mensual Estimado</p>
            <p className="font-bold text-lg text-emerald-500 dark:text-emerald-600">{formatMoney(effectiveContrib)}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 mb-1">Fecha Estimada</p>
            <p className="font-bold text-lg text-slate-900 dark:text-white">{monthNames[projDate.getMonth()]} de {projDate.getFullYear()}</p>
          </div>
        </>
      );
    } else {
      return <div className="col-span-2 text-slate-400 dark:text-slate-500 text-xs text-center">Configura tu plan de aporte para ver la proyección.</div>;
    }
  };

  const efTxs = expandTransactionsForPeriod(transactions.filter(t => t.goalId === 'emergency'), filterDate);

  return (
    <div className="animate-fade-in">
      <div className="flex justify-between items-center mb-6">
        <button onClick={() => setTab('goals')} className="text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white font-medium text-sm flex items-center gap-2">
          <ArrowLeft size={16} /> Volver a Metas
        </button>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Fondo de Emergencia</h2>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="glass-card rounded-3xl p-6 border border-slate-200 dark:border-slate-800 h-fit space-y-6">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 flex items-center justify-center"><ShieldCheck size={18} /></div>
              <h3 className="font-bold text-slate-800 dark:text-white text-sm uppercase tracking-wide">Tu Fondo</h3>
            </div>
            
            <div className="flex justify-between items-center mb-1">
              <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase">Gasto Mensual Base ($)</label>
              <div className="flex items-center gap-1.5">
                <input type="checkbox" checked={emergencyFund.useRealBaseExpense} onChange={e => handleConfigChange({ useRealBaseExpense: e.target.checked })} className="w-3 h-3 text-brand-600 rounded focus:ring-brand-500" />
                <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 cursor-pointer">Usar fijos del mes</label>
              </div>
            </div>
            <input type="number" readOnly={emergencyFund.useRealBaseExpense} value={calculatedBaseExpense || ''} onChange={e => handleConfigChange({ baseExpense: parseFloat(e.target.value) || 0 })} className={`w-full border border-slate-200 dark:border-slate-700 rounded-xl p-3 outline-none text-lg font-bold mb-4 ${emergencyFund.useRealBaseExpense ? 'bg-slate-100 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400' : 'bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-white'}`} />
            
            <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-1 uppercase">Objetivo (Meses de gastos)</label>
            <div className="flex gap-2 mb-6">
              {[3, 6, 12].map(m => (
                <button key={m} onClick={() => handleConfigChange({ targetMonths: m })} className={`flex-1 text-xs py-2.5 rounded-lg font-bold transition-colors border ${emergencyFund.targetMonths === m ? 'bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-400 border-brand-200 dark:border-transparent shadow-sm' : 'bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'}`}>
                  {m} meses
                </button>
              ))}
            </div>
          </div>

          <div className="pt-6 border-t border-slate-100 dark:border-slate-800">
            <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-2 uppercase">Plan de Aporte Mensual</label>
            <div className="flex gap-2 mb-4 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
              <button onClick={() => handleConfigChange({ contribType: 'fixed' })} className={`flex-1 text-[10px] font-bold py-2 rounded-md transition-all ${emergencyFund.contribType === 'fixed' ? 'bg-white dark:bg-slate-700 shadow-sm text-brand-700 dark:text-white' : 'text-slate-500 dark:text-slate-400'}`}>Monto Fijo</button>
              <button onClick={() => handleConfigChange({ contribType: 'pct' })} className={`flex-1 text-[10px] font-bold py-2 rounded-md transition-all ${emergencyFund.contribType === 'pct' ? 'bg-white dark:bg-slate-700 shadow-sm text-brand-700 dark:text-white' : 'text-slate-500 dark:text-slate-400'}`}>% del Ahorro</button>
            </div>
            
            {emergencyFund.contribType === 'fixed' ? (
              <div className="flex flex-col gap-3">
                <input type="number" value={emergencyFund.autoContrib || ''} onChange={e => handleConfigChange({ autoContrib: parseFloat(e.target.value) || 0 })} className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-3 outline-none text-sm font-medium dark:text-white" placeholder="Monto mensual ($)" />
                <input type="date" value={emergencyFund.autoContribDate} onChange={e => handleConfigChange({ autoContribDate: e.target.value })} className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-3 outline-none text-sm font-medium dark:text-white" />
              </div>
            ) : (
              <div>
                <div className="flex items-center gap-3">
                  <input type="range" min="1" max="100" value={emergencyFund.autoContribPct} onChange={e => handleConfigChange({ autoContribPct: parseInt(e.target.value) })} className="flex-1 accent-brand-500 cursor-pointer" />
                  <span className="text-sm font-bold w-12 text-right">{emergencyFund.autoContribPct}%</span>
                </div>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">Aprox: <span className="font-bold text-emerald-600 dark:text-emerald-400">{formatMoney(effectiveContrib)}</span>/mes</p>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-2 space-y-6 flex flex-col">
          <div className="glass-card rounded-3xl p-8 inverted-card shadow-xl relative overflow-hidden flex-shrink-0">
            <div className="relative z-10">
              <p className="text-slate-400 dark:text-slate-500 text-[10px] font-bold uppercase tracking-widest mb-1">Cobertura Actual</p>
              <div className="flex items-end gap-3 mb-2">
                <h3 className="text-5xl font-bold">{coverageMonths.toFixed(1)}</h3>
                <span className="text-2xl font-medium text-slate-300 dark:text-slate-600 mb-1">meses</span>
              </div>
              <p className="text-sm text-slate-300 dark:text-slate-600 mb-6">Objetivo: {emergencyFund.targetMonths} meses &bull; {formatMoney(target)}</p>
              
              <div className="relative w-full bg-slate-800/80 dark:bg-slate-200 rounded-full h-4 mb-8 mt-4 border border-slate-700 dark:border-slate-300 overflow-hidden">
                <div className="bg-brand-500 h-4 absolute left-0 top-0 transition-all duration-1000" style={{ width: `${Math.min(pctOfTarget, 100)}%` }}></div>
                {effectiveContrib > 0 && balance < target && (
                  <div className="bg-emerald-400 dark:bg-emerald-500 h-4 absolute top-0 transition-all duration-1000 opacity-80" style={{ left: `${Math.min(pctOfTarget, 100)}%`, width: `${Math.min(projectedPct, 100 - pctOfTarget)}%` }}></div>
                )}
                <div className="absolute top-0 left-[25%] h-full w-0.5 bg-slate-900 dark:bg-white z-10"></div>
                <div className="absolute top-5 left-[25%] text-[10px] text-slate-400 dark:text-slate-500 font-bold -translate-x-1/2">3M</div>
                <div className="absolute top-0 left-[50%] h-full w-0.5 bg-slate-900 dark:bg-white z-10"></div>
                <div className="absolute top-5 left-[50%] text-[10px] text-slate-400 dark:text-slate-500 font-bold -translate-x-1/2">6M</div>
                <div className="absolute top-5 right-0 text-[10px] text-slate-400 dark:text-slate-500 font-bold">12M</div>
              </div>
              
              <p className="text-xs text-slate-400 dark:text-slate-500 font-medium">
                <span className="text-brand-600 dark:text-brand-400 font-bold">{pctOfTarget.toFixed(1)}% completado</span>
                {projectedPct > 0 && <span className="text-emerald-600 dark:text-emerald-400 font-bold"> + {projectedPct.toFixed(1)}% proyectado este mes</span>}
                {' '}&bull; faltan {formatMoney(missing)}
              </p>
            </div>
            <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-brand-500 rounded-full blur-3xl opacity-20"></div>
            
            <div className="mt-8 pt-6 border-t border-slate-700 dark:border-slate-200 grid grid-cols-2 gap-4">
              {renderProjection()}
            </div>
          </div>

          <div className="flex gap-3 flex-shrink-0">
            <button onClick={() => openModal('transaction', { type: 'transfer_in', goalId: 'emergency' })} className="flex-1 bg-brand-500 hover:bg-brand-600 text-white font-bold py-3.5 px-6 rounded-xl transition-colors shadow-md shadow-brand-500/20 flex items-center justify-center gap-2">
              <Plus size={18} /> Ingresar al Fondo
            </button>
            <button onClick={() => openModal('transaction', { type: 'transfer_out', goalId: 'emergency' })} className="flex-1 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-white font-bold py-3.5 px-6 rounded-xl transition-colors shadow-sm flex items-center justify-center gap-2">
              <Minus size={18} /> Retirar
            </button>
          </div>
          
          <div className="glass-card rounded-3xl p-6 flex-1 flex flex-col border border-slate-200 dark:border-slate-800">
            <h3 className="font-bold text-slate-800 dark:text-white mb-4 text-sm uppercase">Historial del Fondo</h3>
            <div className="flex-1 overflow-y-auto no-scrollbar space-y-3">
              {efTxs.map(tx => (
                <div key={tx.id + tx.date} className="flex justify-between items-center py-2 border-b border-slate-100 dark:border-slate-800 last:border-0 text-sm group">
                  <div>
                    <p className="font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1">
                      {tx.desc} {(tx.isRecurring || tx.isVirtual) && <RefreshCw size={12} className="text-brand-500" />}
                    </p>
                    <p className="text-xs text-slate-400 dark:text-slate-500">{formatDate(tx.date)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`font-bold ${tx.type === 'transfer_in' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-600 dark:text-slate-400'}`}>
                      {tx.type === 'transfer_in' ? '+' : '-'}{formatMoney(tx.amount)}
                    </span>
                    <button onClick={() => handleEditTransaction(tx)} className="text-slate-400 hover:text-brand-600 transition-colors opacity-0 group-hover:opacity-100">
                      <Edit2 size={16}/>
                    </button>
                  </div>
                </div>
              ))}
              {efTxs.length === 0 && <p className="text-sm text-slate-400 dark:text-slate-500 text-center mt-6">Aún no hay movimientos en tu fondo.</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
