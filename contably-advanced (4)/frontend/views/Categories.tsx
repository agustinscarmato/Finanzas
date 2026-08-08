import React, { useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { ArrowDownLeft, ArrowUpRight, Edit2, Trash2, Maximize2 } from 'lucide-react';
import { expandTransactionsForPeriod, formatMoney, formatDate } from '../utils/finance';

export const Categories: React.FC<{ setTab: (t: string) => void }> = ({ setTab }) => {
  const { categories, transactions, filterDate, addCategory, updateCategory, deleteCategory, showConfirm, showPrompt, setGlobalTxCategoryFilter } = useAppContext();
  const [newInc, setNewInc] = useState('');
  const [newExp, setNewExp] = useState('');
  const [selectedCat, setSelectedCat] = useState<{ name: string, type: 'income' | 'expense' } | null>(null);

  const handleAdd = (e: React.FormEvent, type: 'income' | 'expense') => {
    e.preventDefault();
    const val = type === 'income' ? newInc : newExp;
    if (val.trim()) {
      addCategory(type, val.trim());
      if (type === 'income') setNewInc(''); else setNewExp('');
    }
  };

  const handleEdit = (type: 'income' | 'expense', oldName: string) => {
    showPrompt('Editar Categoría', 'Nuevo nombre para la categoría:', (newName) => {
      if (newName && newName.trim() !== "" && newName !== oldName) {
        updateCategory(type, oldName, newName.trim());
        if (selectedCat?.name === oldName) setSelectedCat({ name: newName.trim(), type });
      }
    }, oldName);
  };

  const handleDelete = (type: 'income' | 'expense', name: string) => {
    showConfirm('Eliminar Categoría', `¿Seguro que deseas eliminar la categoría "${name}"?`, () => {
      deleteCategory(type, name);
      if (selectedCat?.name === name) setSelectedCat(null);
    });
  };

  const goToTransactions = () => {
    if (selectedCat) {
      setGlobalTxCategoryFilter(selectedCat.name);
      setTab('transactions');
    }
  };

  // Calculate details for selected category
  let catTotal = 0;
  let globalTotal = 0;
  let catTxs: any[] = [];

  if (selectedCat) {
    const expandedTxs = expandTransactionsForPeriod(transactions, filterDate);
    
    expandedTxs.forEach(tx => {
      if (tx.type === selectedCat.type) {
        globalTotal += tx.amount;
        if (tx.category === selectedCat.name) {
          catTotal += tx.amount;
          catTxs.push(tx);
        }
      }
    });
  }

  const catPct = globalTotal > 0 ? (catTotal / globalTotal) * 100 : 0;

  return (
    <div className="animate-fade-in">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Gestionar Categorías</h2>
        <p className="text-slate-500 dark:text-slate-400 text-sm">Personaliza cómo etiquetas tus movimientos y analiza el detalle.</p>
      </div>
      
      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 space-y-8">
          <div className="glass-card rounded-3xl p-6 border border-emerald-100 dark:border-emerald-900">
            <h3 className="font-bold text-emerald-700 dark:text-emerald-400 mb-4 flex items-center gap-2"><ArrowDownLeft size={20}/> Ingresos</h3>
            <ul className="space-y-2 mb-4">
              {categories.income.map(c => (
                <li key={c} onClick={() => setSelectedCat({ name: c, type: 'income' })} className={`flex justify-between items-center border p-3 rounded-xl shadow-sm group cursor-pointer transition-all ${selectedCat?.name === c ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-500' : 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 hover:border-emerald-300'}`}>
                  <span className={`font-medium ${selectedCat?.name === c ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-700 dark:text-slate-300'}`}>{c}</span>
                  <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={(e) => { e.stopPropagation(); handleEdit('income', c); }} className="text-slate-400 hover:text-brand-600 transition-colors"><Edit2 size={16}/></button>
                    <button onClick={(e) => { e.stopPropagation(); handleDelete('income', c); }} className="text-slate-400 hover:text-rose-500 transition-colors"><Trash2 size={16}/></button>
                  </div>
                </li>
              ))}
            </ul>
            <form onSubmit={e => handleAdd(e, 'income')} className="flex gap-2 mt-4">
              <input type="text" value={newInc} onChange={e => setNewInc(e.target.value)} placeholder="Nueva..." required className="flex-1 bg-slate-50 dark:bg-slate-800 border-0 rounded-xl px-4 py-2 text-sm outline-none dark:text-white" />
              <button type="submit" className="bg-emerald-100 dark:bg-emerald-900 text-emerald-700 dark:text-emerald-300 px-4 py-2 rounded-xl text-sm font-bold hover:bg-emerald-200 transition-colors">+</button>
            </form>
          </div>
          
          <div className="glass-card rounded-3xl p-6 border border-rose-100 dark:border-rose-900">
            <h3 className="font-bold text-rose-700 dark:text-rose-400 mb-4 flex items-center gap-2"><ArrowUpRight size={20}/> Gastos</h3>
            <ul className="space-y-2 mb-4">
              {categories.expense.map(c => (
                <li key={c} onClick={() => setSelectedCat({ name: c, type: 'expense' })} className={`flex justify-between items-center border p-3 rounded-xl shadow-sm group cursor-pointer transition-all ${selectedCat?.name === c ? 'bg-rose-50 dark:bg-rose-900/20 border-rose-500' : 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 hover:border-rose-300'}`}>
                  <span className={`font-medium ${selectedCat?.name === c ? 'text-rose-700 dark:text-rose-400' : 'text-slate-700 dark:text-slate-300'}`}>{c}</span>
                  <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={(e) => { e.stopPropagation(); handleEdit('expense', c); }} className="text-slate-400 hover:text-brand-600 transition-colors"><Edit2 size={16}/></button>
                    <button onClick={(e) => { e.stopPropagation(); handleDelete('expense', c); }} className="text-slate-400 hover:text-rose-500 transition-colors"><Trash2 size={16}/></button>
                  </div>
                </li>
              ))}
            </ul>
            <form onSubmit={e => handleAdd(e, 'expense')} className="flex gap-2 mt-4">
              <input type="text" value={newExp} onChange={e => setNewExp(e.target.value)} placeholder="Nueva..." required className="flex-1 bg-slate-50 dark:bg-slate-800 border-0 rounded-xl px-4 py-2 text-sm outline-none dark:text-white" />
              <button type="submit" className="bg-rose-100 dark:bg-rose-900 text-rose-700 dark:text-rose-300 px-4 py-2 rounded-xl text-sm font-bold hover:bg-rose-200 transition-colors">+</button>
            </form>
          </div>
        </div>

        <div className="lg:col-span-2">
          {selectedCat ? (
            <div className="glass-card rounded-3xl p-6 md:p-8 h-full flex flex-col animate-fade-in">
              <div className="flex justify-between items-start mb-6">
                <div>
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">Detalle de Categoría</p>
                  <h3 className="text-2xl font-bold text-slate-900 dark:text-white">{selectedCat.name}</h3>
                </div>
                <button onClick={goToTransactions} className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-4 py-2 rounded-xl text-sm font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors flex items-center gap-2">
                  <Maximize2 size={16} /> Ver todos
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-8">
                <div className={`p-5 rounded-2xl border ${selectedCat.type === 'income' ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-100 dark:border-emerald-800' : 'bg-rose-50 dark:bg-rose-900/20 border-rose-100 dark:border-rose-800'}`}>
                  <p className="text-xs font-bold text-slate-500 uppercase mb-1">Total del Mes</p>
                  <p className={`text-2xl font-bold ${selectedCat.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                    {formatMoney(catTotal)}
                  </p>
                </div>
                <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                  <p className="text-xs font-bold text-slate-500 uppercase mb-1">% del Total</p>
                  <p className="text-2xl font-bold text-slate-800 dark:text-white">{catPct.toFixed(1)}%</p>
                  <p className="text-[10px] text-slate-400 mt-1">de tus {selectedCat.type === 'income' ? 'ingresos' : 'gastos'}</p>
                </div>
              </div>

              <h4 className="font-bold text-slate-800 dark:text-white mb-4">Historial del Mes</h4>
              <div className="flex-1 overflow-y-auto no-scrollbar space-y-3">
                {catTxs.map(tx => (
                  <div key={tx.id + tx.date} className="flex justify-between items-center py-3 border-b border-slate-100 dark:border-slate-800 last:border-0">
                    <div>
                      <p className="font-medium text-slate-800 dark:text-white">{tx.desc}</p>
                      <p className="text-xs text-slate-400">{formatDate(tx.date)}</p>
                    </div>
                    <span className={`font-bold ${selectedCat.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-800 dark:text-white'}`}>
                      {selectedCat.type === 'income' ? '+' : '-'}{formatMoney(tx.amount)}
                    </span>
                  </div>
                ))}
                {catTxs.length === 0 && <p className="text-sm text-slate-400 text-center py-8">No hay movimientos este mes en esta categoría.</p>}
              </div>
            </div>
          ) : (
            <div className="glass-card rounded-3xl p-8 h-full flex flex-col items-center justify-center text-center border-dashed border-2 border-slate-200 dark:border-slate-700">
              <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center text-slate-400 mb-4">
                <ArrowDownLeft size={24} />
              </div>
              <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-2">Selecciona una categoría</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-xs">Haz clic en cualquier categoría de la lista para ver su detalle, total gastado y el historial de movimientos.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
