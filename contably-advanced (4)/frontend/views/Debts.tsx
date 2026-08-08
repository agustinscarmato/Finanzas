import React from 'react';
import { useAppContext } from '../context/AppContext';
import { expandTransactionsForPeriod, formatMoney } from '../utils/finance';
import { UserPlus } from 'lucide-react';

export const Debts: React.FC<{ setTab: (t: string) => void }> = ({ setTab }) => {
  const { entities, transactions, filterDate, openModal, setCurrentEntityId } = useAppContext();

  const eData: Record<string, any> = {};
  entities.forEach(e => eData[e.id] = { ...e, balance: 0, txCount: 0 });
  
  const eTxs = expandTransactionsForPeriod(transactions.filter(t => t.entityId), filterDate);

  eTxs.forEach(tx => {
    if (tx.entityId && eData[tx.entityId]) {
      eData[tx.entityId].txCount++;
      if (tx.type === 'debt_given') eData[tx.entityId].balance += tx.amount;
      if (tx.type === 'debt_taken') eData[tx.entityId].balance -= tx.amount;
    }
  });

  const eArray = Object.values(eData);

  const handleEntityClick = (id: string) => {
    setCurrentEntityId(id);
    setTab('entity-detail');
  };

  return (
    <div className="animate-fade-in">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Deudas & Socios</h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm">Gestiona cuentas con socios, amigos o empresas.</p>
        </div>
        <button onClick={() => openModal('entity')} className="bg-slate-900 dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-100 text-white dark:text-slate-900 px-4 py-2 rounded-xl text-sm font-bold transition-colors shadow-sm flex items-center gap-2">
          <UserPlus size={18} /> Nuevo Socio
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {eArray.map(e => {
          const bColor = e.balance > 0 ? 'text-blue-600 dark:text-blue-400' : (e.balance < 0 ? 'text-purple-600 dark:text-purple-400' : 'text-slate-500 dark:text-slate-400');
          const bText = e.balance > 0 ? 'Te debe' : (e.balance < 0 ? 'Le debes' : 'A mano');
          const bgBorder = e.balance > 0 ? 'border-t-4 border-t-blue-500' : (e.balance < 0 ? 'border-t-4 border-t-purple-500' : 'border-t-4 border-t-slate-200 dark:border-t-slate-700');

          return (
            <div key={e.id} className={`glass-card rounded-2xl p-5 cursor-pointer hover:shadow-md transition-shadow ${bgBorder}`} onClick={() => handleEntityClick(e.id)}>
              <div className="flex justify-between items-start mb-4">
                <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-300 font-bold text-lg">
                  {e.name.charAt(0).toUpperCase()}
                </div>
                <span className="text-xs font-medium text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-800/50 px-2 py-1 rounded-md">{e.txCount} movs</span>
              </div>
              <h3 className="font-bold text-slate-800 dark:text-white text-lg mb-1 truncate">{e.name}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">{bText}</p>
              <p className={`text-xl font-bold ${bColor}`}>{formatMoney(Math.abs(e.balance))}</p>
            </div>
          );
        })}
        {eArray.length === 0 && <p className="text-slate-500 col-span-full text-center py-8">No tienes socios registrados.</p>}
      </div>
    </div>
  );
};
