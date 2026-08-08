import React from 'react';
import { useAppContext } from '../context/AppContext';
import { expandTransactionsForPeriod, formatMoney, formatDate } from '../utils/finance';
import { ArrowLeft, Edit2, Handshake, ArrowUpRight, ArrowDownLeft } from 'lucide-react';

export const EntityDetail: React.FC<{ setTab: (t: string) => void }> = ({ setTab }) => {
  const { currentEntityId, entities, transactions, filterDate, openModal, handleEditTransaction } = useAppContext();

  const entity = entities.find(e => e.id === currentEntityId);
  if (!entity) {
    setTab('debts');
    return null;
  }

  let balance = 0;
  const rawTxs = transactions.filter(tx => tx.entityId === currentEntityId);
  const eTxs = expandTransactionsForPeriod(rawTxs, filterDate);
  
  eTxs.forEach(tx => {
    if (tx.type === 'debt_given') balance += tx.amount;
    if (tx.type === 'debt_taken') balance -= tx.amount;
  });

  return (
    <div className="animate-fade-in">
      <div className="flex justify-between items-center mb-4">
        <button onClick={() => setTab('debts')} className="text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white font-medium text-sm flex items-center gap-2">
          <ArrowLeft size={16} /> Volver a Socios
        </button>
        <button onClick={() => openModal('entity', entity)} className="text-slate-500 dark:text-slate-400 hover:text-brand-600 dark:hover:text-brand-400 font-medium text-sm flex items-center gap-1 transition-colors">
          <Edit2 size={16} /> Editar Socio
        </button>
      </div>
      
      <div className="glass-card rounded-3xl p-6 md:p-8 mb-6 inverted-card shadow-xl relative overflow-hidden">
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <p className="text-slate-400 dark:text-slate-500 text-sm font-medium mb-1">Estado de cuenta con</p>
            <h2 className="text-3xl font-bold">{entity.name}</h2>
          </div>
          <div className="text-left md:text-right">
            <p className="text-slate-400 dark:text-slate-500 text-sm font-medium mb-1">Balance Neto</p>
            <p className="text-3xl font-bold">{formatMoney(Math.abs(balance))}</p>
            <p className={`text-xs mt-1 ${balance > 0 ? 'text-blue-400' : balance < 0 ? 'text-purple-400' : 'text-slate-400'}`}>
              {balance > 0 ? 'Balance a tu favor (Te debe)' : balance < 0 ? 'Balance en contra (Le debes)' : 'Están a mano (Deuda saldada)'}
            </p>
          </div>
        </div>
        <Handshake className="absolute -bottom-10 -right-4 text-9xl opacity-5" />
      </div>

      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-bold text-slate-800 dark:text-white">Historial de Movimientos</h3>
        <div className="flex gap-2">
          <button onClick={() => openModal('transaction', { type: 'debt_given', entityId: entity.id })} className="bg-blue-50 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-blue-100 dark:hover:bg-blue-500/30">Deuda a Favor</button>
          <button onClick={() => openModal('transaction', { type: 'debt_taken', entityId: entity.id })} className="bg-purple-50 dark:bg-purple-500/20 text-purple-600 dark:text-purple-400 px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-purple-100 dark:hover:bg-purple-500/30">Deuda en Contra</button>
        </div>
      </div>

      <div className="glass-card rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800">
        <table className="w-full text-left border-collapse">
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
            {eTxs.map(tx => {
              const sign = tx.type === 'debt_given' ? '+' : '-';
              const color = tx.type === 'debt_given' ? 'text-blue-600 dark:text-blue-400' : 'text-purple-600 dark:text-purple-400';
              const Icon = tx.type === 'debt_given' ? ArrowUpRight : ArrowDownLeft;

              return (
                <tr key={tx.id + tx.date} className="group hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                  <td className="p-4 text-sm text-slate-500 dark:text-slate-400 w-24">{formatDate(tx.date)}</td>
                  <td className="p-4">
                    <p className="font-semibold text-slate-800 dark:text-white">{tx.desc}</p>
                    <p className="text-xs text-slate-400 dark:text-slate-500 flex items-center gap-1"><Icon size={12} /> {tx.type === 'debt_given' ? 'A favor' : 'En contra'}</p>
                  </td>
                  <td className={`p-4 text-right font-bold ${color}`}>{sign}{formatMoney(tx.amount)}</td>
                  <td className="p-4 text-right opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => handleEditTransaction(tx)} className="text-slate-400 hover:text-brand-600 transition-colors"><Edit2 size={16}/></button>
                  </td>
                </tr>
              );
            })}
            {eTxs.length === 0 && <tr><td colSpan={4} className="p-6 text-center text-slate-400 dark:text-slate-500">No hay movimientos registrados.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
};
