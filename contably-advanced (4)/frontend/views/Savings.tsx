import React, { useState, useEffect } from 'react';
import { useAppContext } from '../context/AppContext';
import { expandTransactionsForPeriod, formatMoney } from '../utils/finance';

export const Savings: React.FC = () => {
  const { transactions, filterDate } = useAppContext();
  const [useReal, setUseReal] = useState(true);
  const [income, setIncome] = useState(0);
  const [fixedExp, setFixedExp] = useState(0);
  const [varExp, setVarExp] = useState(0);
  const [targetPct, setTargetPct] = useState(20);
  const [recortes, setRecortes] = useState<Record<string, boolean>>({});
  const [varCatData, setVarCatData] = useState<Record<string, number>>({});

  useEffect(() => {
    if (useReal) {
      let inc = 0; let fixed = 0; let variable = 0;
      const expandedTxs = expandTransactionsForPeriod(transactions, filterDate);
      const catData: Record<string, number> = {};
      
      expandedTxs.forEach(tx => {
        if (tx.type === 'income') inc += tx.amount;
        if (tx.type === 'expense') {
          if (tx.isRecurring || tx.isVirtual) fixed += tx.amount;
          else {
            variable += tx.amount;
            const cat = tx.category || 'Sin categoría';
            catData[cat] = (catData[cat] || 0) + tx.amount;
          }
        }
      });
      setIncome(inc);
      setFixedExp(fixed);
      setVarExp(variable);
      setVarCatData(catData);
    }
  }, [useReal, transactions, filterDate]);

  const toggleRecorte = (cat: string) => {
    setRecortes(prev => ({ ...prev, [cat]: !prev[cat] }));
  };

  let effectiveVarExp = varExp;
  if (useReal) {
    let recortesTotal = 0;
    for (const cat in recortes) {
      if (recortes[cat] && varCatData[cat]) recortesTotal += varCatData[cat];
    }
    effectiveVarExp = Math.max(0, varExp - recortesTotal);
  }

  const targetSavings = income * (targetPct / 100);
  const freeSpace = income - (fixedExp + effectiveVarExp + targetSavings);
  const actualPossibleSavings = Math.max(0, income - (fixedExp + effectiveVarExp));
  const actualPct = income > 0 ? ((actualPossibleSavings / income) * 100).toFixed(1) : 0;

  let wFijos = income > 0 ? (fixedExp / income) * 100 : 0;
  let wVar = income > 0 ? (effectiveVarExp / income) * 100 : 0;
  let wAhorro = targetPct;
  let wLibre = freeSpace >= 0 ? (freeSpace / income) * 100 : 0;
  let wDeficit = freeSpace < 0 ? (Math.abs(freeSpace) / income) * 100 : 0;
  
  if (freeSpace < 0) wAhorro = Math.max(0, ((targetSavings - Math.abs(freeSpace)) / income) * 100);

  const overflowScale = (wFijos + wVar + wAhorro + wLibre + wDeficit) > 100 ? 100 / (wFijos + wVar + wAhorro + wLibre + wDeficit) : 1;

  return (
    <div className="animate-fade-in">
      <div className="mb-6 flex justify-between items-end">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Calculadora de Ahorro</h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm">Distribución de ingresos y oportunidades de recorte.</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        <div className="space-y-6">
          <div className="glass-card rounded-3xl p-6 border border-slate-200 dark:border-slate-800">
            <div className="flex justify-between items-center mb-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="font-bold text-slate-800 dark:text-white text-sm uppercase tracking-wide">Tus datos mensuales</h3>
              <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800 p-1.5 px-3 rounded-lg border border-slate-100 dark:border-slate-700">
                <input type="checkbox" checked={useReal} onChange={e => setUseReal(e.target.checked)} className="w-4 h-4 text-brand-600 rounded focus:ring-brand-500" />
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">Usar mes actual</label>
              </div>
            </div>
            
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <label className="text-sm font-medium text-slate-600 dark:text-slate-400">Ingreso mensual neto</label>
                <input type="number" readOnly={useReal} value={income} onChange={e => setIncome(parseFloat(e.target.value) || 0)} className={`w-32 border border-slate-200 dark:border-slate-700 rounded-lg py-2 px-3 text-right font-bold outline-none ${useReal ? 'bg-slate-50 dark:bg-slate-800 text-slate-500' : 'bg-white dark:bg-slate-900 dark:text-white'}`} />
              </div>
              <div className="flex justify-between items-center">
                <label className="text-sm font-medium text-slate-600 dark:text-slate-400">Gastos fijos del mes</label>
                <input type="number" readOnly={useReal} value={fixedExp} onChange={e => setFixedExp(parseFloat(e.target.value) || 0)} className={`w-32 border border-slate-200 dark:border-slate-700 rounded-lg py-2 px-3 text-right font-bold outline-none ${useReal ? 'bg-slate-50 dark:bg-slate-800 text-slate-500' : 'bg-white dark:bg-slate-900 dark:text-white'}`} />
              </div>
              <div className="flex justify-between items-center">
                <label className="text-sm font-medium text-slate-600 dark:text-slate-400">Gastos variables estimados</label>
                <input type="number" readOnly={useReal} value={varExp} onChange={e => setVarExp(parseFloat(e.target.value) || 0)} className={`w-32 border border-slate-200 dark:border-slate-700 rounded-lg py-2 px-3 text-right font-bold outline-none ${useReal ? 'bg-slate-50 dark:bg-slate-800 text-slate-500' : 'bg-white dark:bg-slate-900 dark:text-white'}`} />
              </div>
              <div className="flex justify-between items-center pt-4 border-t border-slate-100 dark:border-slate-800">
                <label className="text-sm font-medium text-slate-600 dark:text-slate-400">% Objetivo de ahorro</label>
                <div className="flex items-center gap-3 w-48">
                  <input type="range" min="0" max="100" value={targetPct} onChange={e => setTargetPct(parseInt(e.target.value))} className="flex-1 accent-brand-500" />
                  <span className="text-sm font-bold w-10 text-right bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-400 py-1 rounded-md">{targetPct}%</span>
                </div>
              </div>
            </div>
          </div>

          <div className="glass-card rounded-3xl p-6 border border-slate-200 dark:border-slate-800">
            <h3 className="font-bold text-slate-800 dark:text-white text-sm uppercase tracking-wide mb-1">Acción</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">¿De dónde puedo recortar? Apagá gastos variables para ver cómo impacta en tu ahorro.</p>
            
            {!useReal || Object.keys(varCatData).length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-4">No hay gastos variables este mes para recortar.</p>
            ) : (
              <div className="space-y-3">
                {Object.entries(varCatData).map(([cat, amount]) => {
                  const isCut = recortes[cat] || false;
                  return (
                    <div key={cat} className="flex items-center justify-between bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 p-3 rounded-xl">
                      <div>
                        <p className="text-sm font-bold text-slate-800 dark:text-white">{cat}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{formatMoney(amount)}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-bold ${isCut ? 'text-emerald-500' : 'text-slate-400'}`}>Recortar</span>
                        <div className="relative inline-block w-10 mr-2 align-middle select-none transition duration-200 ease-in">
                          <input type="checkbox" checked={isCut} onChange={() => toggleRecorte(cat)} className="toggle-checkbox absolute block w-5 h-5 rounded-full bg-white dark:bg-slate-900 border-4 dark:border-slate-700 appearance-none cursor-pointer" />
                          <label className="toggle-label block overflow-hidden h-5 rounded-full bg-slate-300 dark:bg-slate-600 cursor-pointer"></label>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="glass-card rounded-3xl p-8 bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-xl relative overflow-hidden inverted-card">
            <div className="relative z-10">
              <p className="text-slate-400 dark:text-slate-500 text-sm font-medium mb-1 uppercase tracking-wide">Podés ahorrar por mes</p>
              <h3 className="text-5xl font-bold text-brand-400 dark:text-brand-600 mb-2">{formatMoney(actualPossibleSavings)}</h3>
              <p className="text-sm text-slate-300 dark:text-slate-600">Equivale al {actualPct}% de tus ingresos · {formatMoney(actualPossibleSavings * 12)} al año</p>
            </div>
            <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-brand-500 rounded-full blur-3xl opacity-20"></div>
          </div>

          <div className="glass-card rounded-3xl p-6 border border-slate-200 dark:border-slate-800">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-slate-800 dark:text-white text-sm uppercase tracking-wide">Distribución del Ingreso</h3>
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Total: {formatMoney(income)}</span>
            </div>
            
            <div className="w-full flex h-4 rounded-full overflow-hidden mb-6 bg-slate-100 dark:bg-slate-800">
              <div className="bg-slate-400 dark:bg-slate-500 transition-all duration-500" style={{ width: `${wFijos * overflowScale}%` }}></div>
              <div className="bg-slate-300 dark:bg-slate-600 transition-all duration-500" style={{ width: `${wVar * overflowScale}%` }}></div>
              <div className="bg-emerald-500 transition-all duration-500" style={{ width: `${wAhorro * overflowScale}%` }}></div>
              <div className="bg-brand-400 transition-all duration-500" style={{ width: `${wLibre * overflowScale}%` }}></div>
              <div className="bg-rose-500 transition-all duration-500" style={{ width: `${wDeficit * overflowScale}%` }}></div>
            </div>
            
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 mb-0.5"><div className="w-2 h-2 rounded-full bg-slate-400 dark:bg-slate-500"></div> Gastos Fijos</div>
                <p className="font-bold text-slate-800 dark:text-white text-sm">{formatMoney(fixedExp)}</p>
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 mb-0.5"><div className="w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-600"></div> Gastos Variables</div>
                <p className="font-bold text-slate-800 dark:text-white text-sm">{formatMoney(effectiveVarExp)}</p>
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 mb-0.5"><div className="w-2 h-2 rounded-full bg-emerald-500"></div> Ahorro (Meta)</div>
                <p className="font-bold text-emerald-700 dark:text-emerald-500 text-sm">{formatMoney(targetSavings)}</p>
              </div>
              <div>
                <div className={`flex items-center gap-1.5 mb-0.5 ${freeSpace >= 0 ? 'text-brand-600 dark:text-brand-400' : 'text-rose-500 dark:text-rose-400'}`}>
                  <div className={`w-2 h-2 rounded-full ${freeSpace >= 0 ? 'bg-brand-400' : 'bg-rose-500'}`}></div> {freeSpace >= 0 ? 'Sin Asignar / Libre' : 'Déficit para Meta'}
                </div>
                <p className={`font-bold text-sm ${freeSpace >= 0 ? 'text-brand-700 dark:text-brand-500' : 'text-rose-700 dark:text-rose-500'}`}>{freeSpace >= 0 ? formatMoney(freeSpace) : `Faltan ${formatMoney(Math.abs(freeSpace))}`}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
