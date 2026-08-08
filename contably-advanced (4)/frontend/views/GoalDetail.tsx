import React from 'react';
import { useAppContext } from '../context/AppContext';
import { calculateGoalBalance, expandTransactionsForPeriod, formatMoney, formatDate, getMonthlySavingsCapacity } from '../utils/finance';
import { ArrowLeft, Edit2, Trash2, Target, Plus, Minus, RefreshCw } from 'lucide-react';

export const GoalDetail: React.FC<{ setTab: (t: string) => void }> = ({ setTab }) => {
  const { currentGoalId, goals, transactions, filterDate, openModal, showConfirm, deleteGoal, handleEditTransaction } = useAppContext();

  const goal = goals.find(g => g.id === currentGoalId);
  if (!goal) {
    setTab('goals');
    return null;
  }

  const currentBal = calculateGoalBalance(transactions, goal.id, 'all');
  const pct = Math.min((currentBal / goal.target) * 100, 100);
  const missing = goal.target - currentBal;

  let effectiveContrib = 0;
  if (goal.calcMode === 'amount' && goal.contribType === 'pct' && goal.autoContribPct) {
    const capacity = getMonthlySavingsCapacity(transactions, filterDate);
    effectiveContrib = capacity * (goal.autoContribPct / 100);
  } else if (goal.autoContrib && goal.autoContrib > 0) {
    effectiveContrib = goal.autoContrib;
  }

  const handleDelete = () => {
    showConfirm('Eliminar Meta', '¿Seguro que deseas eliminar esta meta? Las transferencias hechas seguirán existiendo sin asignar.', () => {
      deleteGoal(goal.id);
      setTab('goals');
    });
  };

  const renderProjection = () => {
    if (effectiveContrib > 0 && missing > 0) {
      const monthsNeeded = Math.ceil(missing / effectiveContrib);
      const projDate = new Date();
      projDate.setMonth(projDate.getMonth() + monthsNeeded);
      const monthNames = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
      
      const altContrib = effectiveContrib * 1.5;
      const altMonths = Math.ceil(missing / altContrib);
      const diffMonths = monthsNeeded - altMonths;

      return (
        <>
          <div className="grid grid-cols-3 gap-4 mb-6 text-center divide-x divide-slate-100 dark:divide-slate-200 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-2xl p-4">
            <div><p className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 mb-1">Ahorrás por mes</p><p className="font-bold text-lg text-emerald-400 dark:text-emerald-600">{formatMoney(effectiveContrib)}</p></div>
            <div><p className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 mb-1">Llegás en</p><p className="font-bold text-lg">{monthNames[projDate.getMonth()]} de {projDate.getFullYear()}</p></div>
            <div><p className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 mb-1">Faltan</p><p className="font-bold text-lg">{monthsNeeded} meses</p></div>
          </div>
          <div className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-4 text-sm text-slate-600 dark:text-slate-300">
            <p className="font-bold text-slate-800 dark:text-white mb-1">Sensibilidad</p>
            Con {formatMoney(altContrib)} por mes llegarías en {monthNames[(new Date().getMonth() + altMonths)%12]} de {new Date().getFullYear() + Math.floor((new Date().getMonth() + altMonths)/12)}, <b>{diffMonths} meses antes</b>.
          </div>
        </>
      );
    } else if (missing > 0 && goal.calcMode === 'amount' && goal.contribType === 'pct' && getMonthlySavingsCapacity(transactions, filterDate) <= 0) {
      return <div className="bg-rose-50 dark:bg-rose-900/20 p-4 rounded-xl border border-rose-100 dark:border-rose-900"><p className="text-sm font-bold text-rose-700 dark:text-rose-400">Tus gastos de este mes superan tus ingresos (o no tienes ahorro libre). Proyección pausada.</p></div>;
    } else if (missing <= 0) {
      return <div className="bg-emerald-50 dark:bg-emerald-900/20 p-4 rounded-xl border border-emerald-200 dark:border-emerald-900"><p className="text-sm font-bold text-emerald-700 dark:text-emerald-400">¡Felicidades! Has alcanzado el objetivo de esta meta.</p></div>;
    } else {
      return <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-xl border border-slate-100 dark:border-slate-700"><p className="text-sm text-slate-500 dark:text-slate-400">Sin plan de ahorro mensual definido o configurado para calcularse por fecha.</p></div>;
    }
  };

  const gTxs = expandTransactionsForPeriod(transactions.filter(t => t.goalId === goal.id), filterDate);

  return (
    <div className="animate-fade-in">
      <div className="flex justify-between items-center mb-4">
        <button onClick={() => setTab('goals')} className="text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white font-medium text-sm flex items-center gap-2">
          <ArrowLeft size={16} /> Volver a Metas
        </button>
        <div className="flex gap-3">
          <button onClick={() => openModal('goal', goal)} className="text-slate-500 dark:text-slate-400 hover:text-brand-600 dark:hover:text-brand-400 p-2 rounded-lg text-sm font-medium flex items-center gap-1 transition-colors">
            <Edit2 size={16} /> Editar
          </button>
          <button onClick={handleDelete} className="text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 p-2 rounded-lg text-sm font-medium flex items-center gap-1 transition-colors">
            <Trash2 size={16} /> Eliminar
          </button>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-2 glass-card rounded-3xl p-6 md:p-8 border-t-8 border-brand-500 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-6">
              <div>
                <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1">{goal.type}</p>
                <h2 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white">{goal.name}</h2>
              </div>
              <div className={`w-16 h-16 rounded-2xl ${goal.color} text-white flex items-center justify-center text-3xl shadow-lg shadow-brand-500/20`}>
                <Target size={32} />
              </div>
            </div>
            
            <div className="mb-6">
              <div className="flex justify-between items-end mb-2">
                <p className="text-slate-800 dark:text-white font-bold text-2xl">{formatMoney(currentBal)}</p>
                <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">de {formatMoney(goal.target)}</p>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-4 mb-2 overflow-hidden relative">
                <div className={`${goal.color} h-4 rounded-full transition-all duration-1000 ease-out flex items-center justify-end px-2`} style={{ width: `${pct}%` }}></div>
              </div>
              <p className="text-xs text-slate-400 dark:text-slate-500 font-medium">{pct.toFixed(1)}% completado &bull; Faltan {formatMoney(missing > 0 ? missing : 0)}</p>
            </div>

            {renderProjection()}
          </div>
          
          <div className="mt-8 flex gap-3">
            <button onClick={() => openModal('transaction', { type: 'transfer_in', goalId: goal.id })} className="flex-1 bg-brand-500 hover:bg-brand-600 text-white font-bold py-3.5 px-6 rounded-xl transition-colors shadow-md shadow-brand-500/20 flex items-center justify-center gap-2">
              <Plus size={18} /> Ingresar
            </button>
            <button onClick={() => openModal('transaction', { type: 'transfer_out', goalId: goal.id })} className="flex-1 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-white font-bold py-3.5 px-6 rounded-xl transition-colors shadow-sm flex items-center justify-center gap-2">
              <Minus size={18} /> Retirar
            </button>
          </div>
        </div>
        
        <div className="glass-card rounded-3xl p-6 h-full flex flex-col">
          <h3 className="font-bold text-slate-800 dark:text-white mb-4">Historial</h3>
          <div className="flex-1 overflow-y-auto no-scrollbar space-y-3">
            {gTxs.map(tx => (
              <div key={tx.id + tx.date} className="group flex justify-between items-center py-2 border-b border-slate-100 dark:border-slate-800 last:border-0 text-sm">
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
            {gTxs.length === 0 && <p className="text-sm text-slate-400 dark:text-slate-500 text-center mt-10">No hay transferencias.</p>}
          </div>
        </div>
      </div>
    </div>
  );
};
