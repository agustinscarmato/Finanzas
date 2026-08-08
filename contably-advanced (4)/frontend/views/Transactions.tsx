import React, { useState, useEffect } from 'react';
import { useAppContext } from '../context/AppContext';
import { expandTransactionsForPeriod, formatMoney, formatDate } from '../utils/finance';
import { PlusCircle, MinusCircle, ArrowUpRight, ArrowDownLeft, ArrowLeftRight, Edit2, Trash2, RefreshCw } from 'lucide-react';

export const Transactions: React.FC = () => {
  const { transactions, categories, entities, goals, openModal, deleteTransaction, globalTxCategoryFilter, setGlobalTxCategoryFilter, handleEditTransaction } = useAppContext();
  const [txFilterDate, setTxFilterDate] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [catFilter, setCatFilter] = useState(globalTxCategoryFilter || 'all');

  useEffect(() => {
    if (globalTxCategoryFilter !== 'all') {
      setCatFilter(globalTxCategoryFilter);
      // Reset it so it doesn't stick forever if user navigates away and back
      setGlobalTxCategoryFilter('all');
    }
  }, [globalTxCategoryFilter, setGlobalTxCategoryFilter]);

  const txsToProcess = expandTransactionsForPeriod(transactions, txFilterDate).sort((a, b) => b.date.localeCompare(a.date));
  
  const filteredTxs = txsToProcess.filter(tx => {
    const matchCat = catFilter === 'all' || tx.category === catFilter;
    const matchType = typeFilter === 'all' || 
                      (typeFilter === 'recurring' && (tx.isRecurring || tx.isVirtual)) || 
                      (typeFilter === 'oneoff' && !tx.isRecurring && !tx.isVirtual);
    return matchCat && matchType;
  });

  const allCats = [...categories.income, ...categories.expense];

  return (
    <div className="animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between md:items-center mb-6 gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Movimientos</h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm">Registra y clasifica tus transacciones rápidamente.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="flex items-center bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
            <input type="month" value={txFilterDate === 'all' ? '' : txFilterDate} onChange={e => setTxFilterDate(e.target.value || 'all')} className="bg-transparent border-none px-3 py-2 text-sm focus:ring-0 outline-none text-slate-600 dark:text-slate-300 font-medium" />
            <button onClick={() => setTxFilterDate('all')} className="bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 px-3 py-2 text-sm font-bold transition-colors border-l border-slate-200 dark:border-slate-700">Ver Todos</button>
          </div>
          <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm outline-none dark:text-white">
            <option value="all">Todos los tipos</option>
            <option value="oneoff">Solo Variables (Únicos)</option>
            <option value="recurring">Solo Fijos (Recurrentes)</option>
          </select>
          <select value={catFilter} onChange={e => setCatFilter(e.target.value)} className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm outline-none dark:text-white">
            <option value="all">Todas las categorías</option>
            {allCats.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>
      
      <div className="flex gap-3 mb-6 overflow-x-auto pb-2 no-scrollbar">
        <button onClick={() => openModal('transaction', { type: 'income' })} className="flex-shrink-0 bg-emerald-50 dark:bg-emerald-500/10 hover:bg-emerald-100 text-emerald-700 dark:text-emerald-400 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors flex items-center gap-2"><PlusCircle size={18} /> Ingreso</button>
        <button onClick={() => openModal('transaction', { type: 'expense' })} className="flex-shrink-0 bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-100 text-rose-700 dark:text-rose-400 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors flex items-center gap-2"><MinusCircle size={18} /> Gasto</button>
        <div className="w-px bg-slate-200 dark:bg-slate-700 mx-1"></div>
        <button onClick={() => openModal('transaction', { type: 'debt_given' })} className="flex-shrink-0 bg-blue-50 dark:bg-blue-500/10 hover:bg-blue-100 text-blue-700 dark:text-blue-400 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors flex items-center gap-2"><ArrowUpRight size={18} /> Deuda a Favor</button>
        <button onClick={() => openModal('transaction', { type: 'debt_taken' })} className="flex-shrink-0 bg-purple-50 dark:bg-purple-500/10 hover:bg-purple-100 text-purple-700 dark:text-purple-400 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors flex items-center gap-2"><ArrowDownLeft size={18} /> Deuda en Contra</button>
        <div className="w-px bg-slate-200 dark:bg-slate-700 mx-1"></div>
        <button onClick={() => openModal('transaction', { type: 'transfer_in' })} className="flex-shrink-0 bg-amber-50 dark:bg-amber-500/10 hover:bg-amber-100 text-amber-700 dark:text-amber-400 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors flex items-center gap-2"><ArrowLeftRight size={18} /> Transferencia</button>
      </div>
      
      <div className="glass-card rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider">
                <th className="p-4 font-semibold">Fecha</th>
                <th className="p-4 font-semibold">Descripción / Entidad</th>
                <th className="p-4 font-semibold">Categoría / Tipo</th>
                <th className="p-4 font-semibold text-right">Monto</th>
                <th className="p-4 w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {filteredTxs.map(tx => {
                const eName = tx.entityId ? entities.find(e => e.id === tx.entityId)?.name : '';
                const gName = tx.goalId ? (tx.goalId === 'emergency' ? 'Fondo de Emergencia' : goals.find(g => g.id === tx.goalId)?.name) : '';
                const subText = eName ? `(${eName})` : (gName ? `(${gName})` : '');
                const sign = (tx.type === 'income' || tx.type === 'debt_taken' || tx.type === 'transfer_out') ? '+' : '-';
                const amountColor = tx.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : tx.type === 'expense' ? 'text-rose-600 dark:text-rose-400' : tx.type.includes('transfer') ? 'text-amber-600 dark:text-amber-400' : 'text-slate-800 dark:text-white';

                return (
                  <tr key={tx.id + tx.date} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors group">
                    <td className="p-4 text-slate-500 dark:text-slate-400 whitespace-nowrap">{formatDate(tx.date)}</td>
                    <td className="p-4 font-semibold text-slate-800 dark:text-white flex items-center gap-1">
                      {tx.desc} <span className="text-slate-400 text-xs font-normal ml-1">{subText}</span>
                      {(tx.isRecurring || tx.isVirtual) && <RefreshCw size={14} className="text-brand-500 ml-1" />}
                    </td>
                    <td className="p-4">
                      {tx.category ? <span className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs rounded-lg font-medium">{tx.category}</span> :
                       tx.goalId ? <span className="px-2.5 py-1 bg-amber-50 dark:bg-amber-500/20 text-amber-700 dark:text-amber-400 text-xs rounded-lg font-medium">Meta</span> :
                       <span className="px-2.5 py-1 bg-blue-50 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 text-xs rounded-lg font-medium">Deuda</span>}
                    </td>
                    <td className={`p-4 text-right font-bold ${amountColor}`}>{sign}{formatMoney(tx.amount)}</td>
                    <td className="p-4 text-right flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => handleEditTransaction(tx)} className="text-slate-400 hover:text-brand-600 transition-colors"><Edit2 size={16}/></button>
                      {!tx.isVirtual && <button onClick={() => deleteTransaction(tx.id)} className="text-slate-400 hover:text-rose-500 transition-colors"><Trash2 size={16}/></button>}
                    </td>
                  </tr>
                );
              })}
              {filteredTxs.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-slate-500">No hay movimientos para los filtros aplicados.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
