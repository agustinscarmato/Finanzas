import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { Transaction } from '../types';
import { PlusCircle, MinusCircle } from 'lucide-react';

export const Transactions: React.FC = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadTxs = async () => {
      const data = await api.getTransactions();
      setTransactions(data);
      setLoading(false);
    };
    loadTxs();
  }, []);

  const formatMoney = (amount: number) => {
    return new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(amount);
  };

  return (
    <div className="animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between md:items-center mb-6 gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Movimientos</h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm">Registra y clasifica tus transacciones rápidamente.</p>
        </div>
      </div>
      
      <div className="flex gap-3 mb-6 overflow-x-auto pb-2 no-scrollbar">
        <button className="flex-shrink-0 bg-emerald-50 dark:bg-emerald-500/10 hover:bg-emerald-100 text-emerald-700 dark:text-emerald-400 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors flex items-center gap-2">
          <PlusCircle size={18} /> Ingreso
        </button>
        <button className="flex-shrink-0 bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-100 text-rose-700 dark:text-rose-400 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors flex items-center gap-2">
          <MinusCircle size={18} /> Gasto
        </button>
      </div>
      
      <div className="glass-card rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider">
                <th className="p-4 font-semibold">Fecha</th>
                <th className="p-4 font-semibold">Descripción</th>
                <th className="p-4 font-semibold">Tipo</th>
                <th className="p-4 font-semibold text-right">Monto</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {loading ? (
                <tr><td colSpan={4} className="p-8 text-center text-slate-500">Cargando...</td></tr>
              ) : transactions.map(tx => (
                <tr key={tx.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                  <td className="p-4 text-slate-500 dark:text-slate-400">{tx.date}</td>
                  <td className="p-4 font-semibold text-slate-800 dark:text-white">{tx.description}</td>
                  <td className="p-4">
                    <span className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs rounded-lg font-medium">
                      {tx.type === 'income' ? 'Ingreso' : tx.type === 'expense' ? 'Gasto' : 'Deuda'}
                    </span>
                  </td>
                  <td className={`p-4 text-right font-bold ${tx.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-800 dark:text-white'}`}>
                    {tx.type === 'income' ? '+' : '-'}{formatMoney(tx.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
