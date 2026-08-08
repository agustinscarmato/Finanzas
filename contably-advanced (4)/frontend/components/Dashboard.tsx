import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { DashboardSummary, Transaction } from '../types';
import { TrendingUp, TrendingDown, ArrowUpRight, ArrowDownLeft } from 'lucide-react';

export const Dashboard: React.FC = () => {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [recentTxs, setRecentTxs] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [sumData, txData] = await Promise.all([
          api.getDashboardSummary('all'),
          api.getTransactions()
        ]);
        setSummary(sumData);
        setRecentTxs(txData.slice(0, 4));
      } catch (error) {
        console.error("Error loading dashboard", error);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const formatMoney = (amount: number) => {
    return new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(amount);
  };

  if (loading || !summary) {
    return <div className="p-8 text-slate-500 dark:text-slate-400">Cargando datos desde la API...</div>;
  }

  const balance = summary.income - summary.expense;

  return (
    <div className="animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 gap-4">
        <div>
          <p className="text-slate-500 dark:text-slate-400 text-sm font-medium mb-2">Balance Total (Liquidez)</p>
          <h2 className="text-4xl md:text-5xl font-bold tracking-tight text-slate-900 dark:text-white">
            {formatMoney(balance)}
          </h2>
        </div>
        <div className="flex gap-4 w-full md:w-auto">
          <div className="glass-card p-4 rounded-2xl flex-1 md:flex-none">
            <p className="text-slate-500 dark:text-slate-400 text-xs font-medium mb-1">Ahorro del Mes</p>
            <p className={`text-xl font-semibold ${summary.savings >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
              {summary.savings >= 0 ? '+' : ''}{formatMoney(summary.savings)}
            </p>
          </div>
          <div className="glass-card p-4 rounded-2xl flex-1 md:flex-none">
            <p className="text-slate-500 dark:text-slate-400 text-xs font-medium mb-1">Balance Deudas</p>
            <p className="text-xl font-semibold text-blue-500 dark:text-blue-400">
              {formatMoney(summary.netDebt)}
            </p>
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="glass-card rounded-2xl p-5 border-l-4 border-emerald-500">
              <div className="flex justify-between items-center mb-2">
                <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">Ingresos</p>
                <TrendingUp className="text-emerald-500" size={20} />
              </div>
              <p className="text-2xl font-bold text-slate-800 dark:text-white">{formatMoney(summary.income)}</p>
            </div>
            <div className="glass-card rounded-2xl p-5 border-l-4 border-rose-500">
              <div className="flex justify-between items-center mb-2">
                <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">Gastos</p>
                <TrendingDown className="text-rose-500" size={20} />
              </div>
              <p className="text-2xl font-bold text-slate-800 dark:text-white">{formatMoney(summary.expense)}</p>
            </div>
          </div>

          <div className="glass-card rounded-3xl p-6">
            <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-4">Últimos Movimientos</h3>
            <div className="space-y-3">
              {recentTxs.map(tx => (
                <div key={tx.id} className="flex justify-between items-center py-2 border-b border-slate-50 dark:border-slate-800/50 last:border-0">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      tx.type === 'income' ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400' :
                      tx.type === 'expense' ? 'bg-rose-50 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400' :
                      'bg-blue-50 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400'
                    }`}>
                      {tx.type === 'income' ? <ArrowDownLeft size={20} /> : <ArrowUpRight size={20} />}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-800 dark:text-white">{tx.description}</p>
                      <p className="text-xs text-slate-400 dark:text-slate-500">{tx.date}</p>
                    </div>
                  </div>
                  <span className={`font-semibold text-sm ${tx.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-800 dark:text-white'}`}>
                    {tx.type === 'income' ? '+' : '-'}{formatMoney(tx.amount)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="glass-card rounded-3xl p-6 flex flex-col h-full">
          <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-6">Tus Metas</h3>
          <div className="space-y-5 flex-1">
            <div className="cursor-pointer group">
              <div className="flex justify-between text-sm mb-1">
                <span className="font-semibold text-slate-700 dark:text-slate-200">Fondo de Emergencia</span>
                <span className="text-slate-500 dark:text-slate-400 font-medium">45%</span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2">
                <div className="bg-brand-500 h-2 rounded-full" style={{ width: '45%' }}></div>
              </div>
            </div>
            <div className="cursor-pointer group">
              <div className="flex justify-between text-sm mb-1">
                <span className="font-semibold text-slate-700 dark:text-slate-200">Viaje a Japón</span>
                <span className="text-slate-500 dark:text-slate-400 font-medium">12%</span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2">
                <div className="bg-purple-500 h-2 rounded-full" style={{ width: '12%' }}></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
