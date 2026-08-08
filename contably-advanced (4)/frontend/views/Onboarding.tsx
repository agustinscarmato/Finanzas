import React, { useState, useEffect } from 'react';
import { useAppContext } from '../context/AppContext';
import { Rocket, CheckCircle, ArrowRight, ArrowLeft, ShieldCheck, Target, TrendingUp, Info, PieChart, Bell, Save, Home } from 'lucide-react';
import { formatMoney, expandTransactionsForPeriod } from '../utils/finance';

export const Onboarding: React.FC<{ setTab: (t: string) => void }> = ({ setTab }) => {
  const { userProfile, updateUserProfile, transactions, showToast } = useAppContext();
  
  // Local state for the 7 steps
  const [step, setStep] = useState(1);
  
  // Step 1: Fundamentals (Q&A state)
  const [q1, setQ1] = useState(false);
  const [q2, setQ2] = useState(false);
  const [q3, setQ3] = useState(false);

  // Step 2: Goal
  const [goalAmount, setGoalAmount] = useState(userProfile.planGoalAmount?.toString() || '1000000');
  const [goalMonths, setGoalMonths] = useState(userProfile.planGoalMonths?.toString() || '12');

  // Step 3: Profile
  const [risk, setRisk] = useState<'Conservador' | 'Moderado' | 'Agresivo' | null>(userProfile.riskProfile);

  // Step 5: Projection
  const [projContrib, setProjContrib] = useState(userProfile.planMonthlyContrib?.toString() || '50000');
  const [projMonths, setProjMonths] = useState(userProfile.planGoalMonths?.toString() || '12');
  const [projTNA, setProjTNA] = useState(userProfile.planTNA?.toString() || '40');

  // Step 6: Structure
  const [pPesos, setPPesos] = useState(userProfile.planPortfolio?.pesos || 25);
  const [pUsd, setPUsd] = useState(userProfile.planPortfolio?.usd || 25);
  const [pFixed, setPFixed] = useState(userProfile.planPortfolio?.fixed || 25);
  const [pVar, setPVar] = useState(userProfile.planPortfolio?.variable || 25);

  // Step 7: Reminder
  const [reminder, setReminder] = useState(userProfile.planReminder || 'Mensual');

  // Calculate current balance for Step 1 context
  const [currentIncome, setCurrentIncome] = useState(0);
  const [currentExpense, setCurrentExpense] = useState(0);

  useEffect(() => {
    const currentMonth = new Date().toISOString().slice(0, 7);
    const txs = expandTransactionsForPeriod(transactions, currentMonth);
    let inc = 0; let exp = 0;
    txs.forEach(t => {
      if (t.type === 'income') inc += t.amount;
      if (t.type === 'expense') exp += t.amount;
    });
    setCurrentIncome(inc);
    setCurrentExpense(exp);
  }, [transactions]);

  const nextStep = () => setStep(s => Math.min(s + 1, 8));
  const prevStep = () => setStep(s => Math.max(s - 1, 1));
  const goHome = () => setTab('dashboard');

  const savePlan = () => {
    updateUserProfile({
      completedOnboarding: true,
      riskProfile: risk,
      planGoalAmount: parseFloat(goalAmount),
      planGoalMonths: parseInt(goalMonths),
      planMonthlyContrib: parseFloat(projContrib),
      planTNA: parseFloat(projTNA),
      planPortfolio: { pesos: pPesos, usd: pUsd, fixed: pFixed, variable: pVar },
      planReminder: reminder
    });
    showToast('¡Plan de Inversión guardado con éxito!');
    setTab('dashboard');
  };

  // Projection Math
  const calculateFV = (pmt: number, months: number, tna: number) => {
    if (tna === 0) return pmt * months;
    const r = (tna / 100) / 12;
    return pmt * ((Math.pow(1 + r, months) - 1) / r) * (1 + r);
  };

  const fvPlan = calculateFV(parseFloat(projContrib) || 0, parseInt(projMonths) || 1, parseFloat(projTNA) || 0);
  const pfTna = Math.max(0, (parseFloat(projTNA) || 0) - 15); // Simulate Plazo Fijo as TNA - 15%
  const fvPF = calculateFV(parseFloat(projContrib) || 0, parseInt(projMonths) || 1, pfTna);

  // Normalize Portfolio
  const totalP = pPesos + pUsd + pFixed + pVar;
  const nPesos = totalP > 0 ? (pPesos / totalP) * 100 : 25;
  const nUsd = totalP > 0 ? (pUsd / totalP) * 100 : 25;
  const nFixed = totalP > 0 ? (pFixed / totalP) * 100 : 25;
  const nVar = totalP > 0 ? (pVar / totalP) * 100 : 25;

  let riskLabel = 'Moderado';
  if (nVar > 50) riskLabel = 'Agresivo';
  else if (nPesos + nFixed > 70) riskLabel = 'Conservador';

  const renderStepContent = () => {
    switch (step) {
      case 1:
        return (
          <div className="animate-fade-in">
            <h3 className="text-2xl font-bold text-slate-800 dark:text-white mb-2">Paso 1: Fundamentos</h3>
            <p className="text-slate-600 dark:text-slate-300 mb-6">Lo básico, en 3 preguntas. Toca para revelar la respuesta.</p>
            
            <div className="grid md:grid-cols-3 gap-4 mb-8">
              <div className="glass-card p-4 rounded-2xl border border-slate-200 dark:border-slate-700">
                <p className="text-xs font-bold text-slate-400 mb-1">TU BALANCE ACTUAL</p>
                <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">Ingresos: {formatMoney(currentIncome)}</p>
                <p className="text-lg font-bold text-rose-600 dark:text-rose-400">Gastos: {formatMoney(currentExpense)}</p>
                <p className="text-xs text-slate-500 mt-2">Sincronizado de tus movimientos.</p>
              </div>
            </div>

            <div className="space-y-4 text-left">
              <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
                <button onClick={() => setQ1(!q1)} className="w-full p-4 text-left font-bold text-slate-800 dark:text-white bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 flex justify-between items-center">
                  ¿Qué es la inflación? <span className="text-brand-500">{q1 ? '-' : '+'}</span>
                </button>
                {q1 && <div className="p-4 bg-white dark:bg-slate-900 text-sm text-slate-600 dark:text-slate-300">Es el aumento generalizado y sostenido de los precios. Hace que tu dinero pierda valor con el tiempo si no lo inviertes.</div>}
              </div>
              <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
                <button onClick={() => setQ2(!q2)} className="w-full p-4 text-left font-bold text-slate-800 dark:text-white bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 flex justify-between items-center">
                  ¿Qué es la TIR (Tasa Interna de Retorno)? <span className="text-brand-500">{q2 ? '-' : '+'}</span>
                </button>
                {q2 && <div className="p-4 bg-white dark:bg-slate-900 text-sm text-slate-600 dark:text-slate-300">Es la rentabilidad anualizada que te ofrece una inversión (como un bono). Te permite comparar fácilmente qué inversión rinde más.</div>}
              </div>
              <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
                <button onClick={() => setQ3(!q3)} className="w-full p-4 text-left font-bold text-slate-800 dark:text-white bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 flex justify-between items-center">
                  ¿Qué es el riesgo país? <span className="text-brand-500">{q3 ? '-' : '+'}</span>
                </button>
                {q3 && <div className="p-4 bg-white dark:bg-slate-900 text-sm text-slate-600 dark:text-slate-300">Es un índice que mide la probabilidad de que un país no pague sus deudas. A mayor riesgo país, los bonos de ese país deben ofrecer mayor TIR para atraer inversores.</div>}
              </div>
            </div>
          </div>
        );
      case 2:
        const reqContrib = (parseFloat(goalAmount) || 0) / (parseInt(goalMonths) || 1);
        return (
          <div className="animate-fade-in">
            <h3 className="text-2xl font-bold text-slate-800 dark:text-white mb-2">Paso 2: Definí tu meta</h3>
            <p className="text-slate-600 dark:text-slate-300 mb-8">¿Cuánto dinero quieres juntar y en cuánto tiempo?</p>
            
            <div className="space-y-6 max-w-md mx-auto text-left">
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">Monto Objetivo ($)</label>
                <input type="number" value={goalAmount} onChange={e => setGoalAmount(e.target.value)} className="w-full text-3xl font-bold bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-xl p-4 focus:border-brand-500 outline-none dark:text-white" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">Plazo (Meses)</label>
                <input type="number" value={goalMonths} onChange={e => { setGoalMonths(e.target.value); setProjMonths(e.target.value); }} className="w-full text-xl font-bold bg-slate-50 dark:bg-slate-800 border-2 border-slate-100 dark:border-slate-700 rounded-xl p-4 focus:border-brand-500 outline-none dark:text-white" />
              </div>
              
              <div className="bg-brand-50 dark:bg-brand-900/20 border border-brand-100 dark:border-brand-800 rounded-xl p-4 text-center">
                <p className="text-xs font-bold text-brand-600 dark:text-brand-400 uppercase mb-1">Aporte Mensual Requerido (Sin invertir)</p>
                <p className="text-2xl font-bold text-brand-700 dark:text-brand-300">{formatMoney(reqContrib)}</p>
              </div>
            </div>
          </div>
        );
      case 3:
        return (
          <div className="animate-fade-in">
            <h3 className="text-2xl font-bold text-slate-800 dark:text-white mb-2">Paso 3: Tu Perfil</h3>
            <p className="text-slate-600 dark:text-slate-300 mb-8">¿Qué tipo de inversor sos?</p>
            <div className="grid md:grid-cols-3 gap-4 text-left">
              <button onClick={() => setRisk('Conservador')} className={`p-6 rounded-2xl border-2 transition-all ${risk === 'Conservador' ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/20' : 'border-slate-200 dark:border-slate-700 hover:border-brand-300'}`}>
                <ShieldCheck size={32} className="text-emerald-500 mb-3" />
                <h4 className="font-bold text-slate-800 dark:text-white mb-2">Conservador</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">Plazo fijo, FCI Money Market. Priorizas no perder capital nominal, aunque pierdas contra la inflación.</p>
              </button>
              <button onClick={() => setRisk('Moderado')} className={`p-6 rounded-2xl border-2 transition-all ${risk === 'Moderado' ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/20' : 'border-slate-200 dark:border-slate-700 hover:border-brand-300'}`}>
                <Target size={32} className="text-blue-500 mb-3" />
                <h4 className="font-bold text-slate-800 dark:text-white mb-2">Moderado</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">FCI Mixtos, Bonos, CEDEARs estables. Buscas ganarle a la inflación asumiendo algo de volatilidad.</p>
              </button>
              <button onClick={() => setRisk('Agresivo')} className={`p-6 rounded-2xl border-2 transition-all ${risk === 'Agresivo' ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/20' : 'border-slate-200 dark:border-slate-700 hover:border-brand-300'}`}>
                <TrendingUp size={32} className="text-purple-500 mb-3" />
                <h4 className="font-bold text-slate-800 dark:text-white mb-2">Agresivo</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">Acciones, Cripto, CEDEARs Tech. Vas a largo plazo y toleras caídas fuertes por mayor rentabilidad.</p>
              </button>
            </div>
          </div>
        );
      case 4:
        return (
          <div className="animate-fade-in">
            <h3 className="text-2xl font-bold text-slate-800 dark:text-white mb-2">Paso 4: Acceso al Mercado</h3>
            <p className="text-slate-600 dark:text-slate-300 mb-8">¿Qué es una ALyC y por qué la necesitás?</p>
            
            <div className="space-y-4 text-left max-w-2xl mx-auto">
              <div className="p-5 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 flex gap-4">
                <Info className="text-brand-500 flex-shrink-0 mt-1" />
                <div>
                  <h4 className="font-bold text-slate-800 dark:text-white mb-1">¿Qué es un Broker (ALyC)?</h4>
                  <p className="text-sm text-slate-600 dark:text-slate-400">Agente de Liquidación y Compensación. Es el intermediario legal que te permite comprar acciones, bonos y CEDEARs en la bolsa.</p>
                </div>
              </div>
              <div className="p-5 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 flex gap-4">
                <ShieldCheck className="text-emerald-500 flex-shrink-0 mt-1" />
                <div>
                  <h4 className="font-bold text-slate-800 dark:text-white mb-1">Seguridad (CNV y Caja de Valores)</h4>
                  <p className="text-sm text-slate-600 dark:text-slate-400">Los brokers están regulados por la CNV. Tus títulos no los guarda el broker, sino la Caja de Valores a tu nombre. Si el broker quiebra, tus inversiones están a salvo.</p>
                </div>
              </div>
              <div className="p-5 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 flex gap-4">
                <Target className="text-purple-500 flex-shrink-0 mt-1" />
                <div>
                  <h4 className="font-bold text-slate-800 dark:text-white mb-1">¿Cómo elegir uno?</h4>
                  <p className="text-sm text-slate-600 dark:text-slate-400">Busca bajas comisiones, buena app móvil y atención al cliente. Ejemplos populares en Argentina: Balanz, Inviu, Bull Market, IOL.</p>
                </div>
              </div>
            </div>
          </div>
        );
      case 5:
        return (
          <div className="animate-fade-in">
            <h3 className="text-2xl font-bold text-slate-800 dark:text-white mb-2">Paso 5: Proyección</h3>
            <p className="text-slate-600 dark:text-slate-300 mb-8">Simulá tu inversión con interés compuesto.</p>
            
            <div className="grid md:grid-cols-2 gap-8 text-left">
              <div className="space-y-6">
                <div>
                  <div className="flex justify-between mb-1">
                    <label className="text-xs font-bold text-slate-500 uppercase">Aporte Mensual ($)</label>
                    <span className="font-bold text-brand-600 dark:text-brand-400">{formatMoney(parseFloat(projContrib) || 0)}</span>
                  </div>
                  <input type="range" min="5000" max="1000000" step="5000" value={projContrib} onChange={e => setProjContrib(e.target.value)} className="w-full accent-brand-500" />
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <label className="text-xs font-bold text-slate-500 uppercase">Plazo (Meses)</label>
                    <span className="font-bold text-brand-600 dark:text-brand-400">{projMonths} meses</span>
                  </div>
                  <input type="range" min="1" max="120" value={projMonths} onChange={e => setProjMonths(e.target.value)} className="w-full accent-brand-500" />
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <label className="text-xs font-bold text-slate-500 uppercase">TNA Esperada (%)</label>
                    <span className="font-bold text-brand-600 dark:text-brand-400">{projTNA}%</span>
                  </div>
                  <input type="range" min="0" max="150" value={projTNA} onChange={e => setProjTNA(e.target.value)} className="w-full accent-brand-500" />
                </div>
              </div>
              
              <div className="space-y-4">
                <div className="bg-brand-50 dark:bg-brand-900/20 border border-brand-200 dark:border-brand-800 rounded-2xl p-6">
                  <p className="text-xs font-bold text-brand-600 dark:text-brand-400 uppercase mb-1">Tu Cartera Proyectada</p>
                  <p className="text-3xl font-bold text-slate-900 dark:text-white mb-2">{formatMoney(fvPlan)}</p>
                  <p className="text-sm text-slate-600 dark:text-slate-400">Aportando {formatMoney(parseFloat(projContrib) || 0)} por {projMonths} meses al {projTNA}% TNA.</p>
                </div>
                <div className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-6">
                  <p className="text-xs font-bold text-slate-500 uppercase mb-1">Vs. Plazo Fijo Tradicional (TNA {pfTna}%)</p>
                  <p className="text-xl font-bold text-slate-700 dark:text-slate-300">{formatMoney(fvPF)}</p>
                </div>
              </div>
            </div>
          </div>
        );
      case 6:
        return (
          <div className="animate-fade-in">
            <h3 className="text-2xl font-bold text-slate-800 dark:text-white mb-2">Paso 6: Estructura</h3>
            <p className="text-slate-600 dark:text-slate-300 mb-8">Diversificá tu portafolio. Ajusta los pesos relativos.</p>
            
            <div className="grid md:grid-cols-2 gap-8 items-center text-left">
              <div className="space-y-6">
                <div>
                  <div className="flex justify-between mb-1">
                    <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-blue-500"></div> Pesos (FCI/CER)</label>
                    <span className="font-bold text-slate-700 dark:text-slate-300">{nPesos.toFixed(0)}%</span>
                  </div>
                  <input type="range" min="0" max="100" value={pPesos} onChange={e => setPPesos(parseInt(e.target.value))} className="w-full accent-blue-500" />
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-emerald-500"></div> Dólares (MEP/ONs)</label>
                    <span className="font-bold text-slate-700 dark:text-slate-300">{nUsd.toFixed(0)}%</span>
                  </div>
                  <input type="range" min="0" max="100" value={pUsd} onChange={e => setPUsd(parseInt(e.target.value))} className="w-full accent-emerald-500" />
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-amber-500"></div> Renta Fija (Bonos)</label>
                    <span className="font-bold text-slate-700 dark:text-slate-300">{nFixed.toFixed(0)}%</span>
                  </div>
                  <input type="range" min="0" max="100" value={pFixed} onChange={e => setPFixed(parseInt(e.target.value))} className="w-full accent-amber-500" />
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-purple-500"></div> Renta Variable (Acciones)</label>
                    <span className="font-bold text-slate-700 dark:text-slate-300">{nVar.toFixed(0)}%</span>
                  </div>
                  <input type="range" min="0" max="100" value={pVar} onChange={e => setPVar(parseInt(e.target.value))} className="w-full accent-purple-500" />
                </div>
              </div>
              
              <div className="flex flex-col items-center justify-center">
                <div 
                  className="w-48 h-48 rounded-full shadow-inner relative flex items-center justify-center transition-all duration-500"
                  style={{
                    background: `conic-gradient(
                      #3b82f6 0% ${nPesos}%,
                      #10b981 ${nPesos}% ${nPesos + nUsd}%,
                      #f59e0b ${nPesos + nUsd}% ${nPesos + nUsd + nFixed}%,
                      #a855f7 ${nPesos + nUsd + nFixed}% 100%
                    )`
                  }}
                >
                  <div className="w-32 h-32 bg-white dark:bg-slate-900 rounded-full flex flex-col items-center justify-center shadow-sm">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Riesgo</span>
                    <span className={`font-bold ${riskLabel === 'Conservador' ? 'text-emerald-500' : riskLabel === 'Moderado' ? 'text-blue-500' : 'text-purple-500'}`}>{riskLabel}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      case 7:
        return (
          <div className="animate-fade-in">
            <h3 className="text-2xl font-bold text-slate-800 dark:text-white mb-2">Paso 7: Recordatorio</h3>
            <p className="text-slate-600 dark:text-slate-300 mb-8">La constancia es clave. ¿Cada cuánto revisarás tu portafolio?</p>
            <div className="grid md:grid-cols-3 gap-4 text-left max-w-2xl mx-auto">
              <button onClick={() => setReminder('Semanal')} className={`p-6 rounded-2xl border-2 transition-all ${reminder === 'Semanal' ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/20' : 'border-slate-200 dark:border-slate-700 hover:border-brand-300'}`}>
                <Bell size={24} className="text-brand-500 mb-3" />
                <h4 className="font-bold text-slate-800 dark:text-white mb-1">Cada semana</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">Ideal para perfiles agresivos o traders activos.</p>
              </button>
              <button onClick={() => setReminder('Mensual')} className={`p-6 rounded-2xl border-2 transition-all ${reminder === 'Mensual' ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/20' : 'border-slate-200 dark:border-slate-700 hover:border-brand-300'}`}>
                <Bell size={24} className="text-brand-500 mb-3" />
                <h4 className="font-bold text-slate-800 dark:text-white mb-1">Cada mes</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">Recomendado. Coincide con el cobro del sueldo.</p>
              </button>
              <button onClick={() => setReminder('Trimestral')} className={`p-6 rounded-2xl border-2 transition-all ${reminder === 'Trimestral' ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/20' : 'border-slate-200 dark:border-slate-700 hover:border-brand-300'}`}>
                <Bell size={24} className="text-brand-500 mb-3" />
                <h4 className="font-bold text-slate-800 dark:text-white mb-1">Cada trimestre</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">Para inversiones pasivas a muy largo plazo.</p>
              </button>
            </div>
          </div>
        );
      case 8:
        return (
          <div className="animate-fade-in">
            <h3 className="text-3xl font-bold text-slate-800 dark:text-white mb-2">Tu Plan Personal de Inversión</h3>
            <p className="text-slate-600 dark:text-slate-300 mb-8">Resumen de tu estrategia financiera.</p>
            
            <div className="grid md:grid-cols-3 gap-4 mb-8 text-left">
              <div className="bg-slate-50 dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700">
                <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Perfil Asignado</p>
                <p className="font-bold text-lg text-slate-800 dark:text-white">{risk || 'No definido'}</p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700">
                <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Meta Principal</p>
                <p className="font-bold text-lg text-slate-800 dark:text-white">{formatMoney(parseFloat(goalAmount) || 0)}</p>
                <p className="text-xs text-slate-500">en {goalMonths} meses</p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700">
                <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Aporte Mensual</p>
                <p className="font-bold text-lg text-brand-600 dark:text-brand-400">{formatMoney(parseFloat(projContrib) || 0)}</p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700">
                <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Proyección Estimada</p>
                <p className="font-bold text-lg text-emerald-600 dark:text-emerald-400">{formatMoney(fvPlan)}</p>
                <p className="text-xs text-slate-500">TNA {projTNA}%</p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700">
                <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Revisión</p>
                <p className="font-bold text-lg text-slate-800 dark:text-white">{reminder}</p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 flex items-center gap-3">
                <div 
                  className="w-12 h-12 rounded-full flex-shrink-0"
                  style={{
                    background: `conic-gradient(#3b82f6 0% ${nPesos}%, #10b981 ${nPesos}% ${nPesos + nUsd}%, #f59e0b ${nPesos + nUsd}% ${nPesos + nUsd + nFixed}%, #a855f7 ${nPesos + nUsd + nFixed}% 100%)`
                  }}
                ></div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Cartera Ideal</p>
                  <p className="text-xs font-bold text-slate-800 dark:text-white">{riskLabel}</p>
                </div>
              </div>
            </div>

            <button onClick={savePlan} className="w-full md:w-auto px-12 bg-brand-600 hover:bg-brand-700 text-white font-bold py-4 rounded-xl transition-colors flex items-center justify-center gap-2 mx-auto shadow-lg shadow-brand-500/30">
              <Save size={20} /> Guardar en mi Perfil
            </button>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="max-w-4xl mx-auto text-center pb-20">
      {/* Progress Bar */}
      <div className="mb-8 flex justify-between items-center text-xs font-bold text-slate-400 uppercase tracking-widest">
        <span>Paso {step} de 8</span>
        <span>{Math.round((step / 8) * 100)}%</span>
      </div>
      <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 mb-10 overflow-hidden">
        <div className="bg-brand-500 h-2 rounded-full transition-all duration-500" style={{ width: `${(step / 8) * 100}%` }}></div>
      </div>

      {/* Content */}
      <div className="min-h-[400px]">
        {renderStepContent()}
      </div>

      {/* Navigation */}
      <div className="fixed bottom-0 left-0 md:left-64 right-0 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 p-4 flex justify-between items-center z-30">
        <div className="flex gap-2">
          <button onClick={goHome} className="p-3 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors flex items-center gap-2 font-bold text-sm">
            <Home size={18} /> <span className="hidden sm:inline">Inicio</span>
          </button>
          <button onClick={prevStep} disabled={step === 1} className="p-3 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors flex items-center gap-2 font-bold text-sm disabled:opacity-30">
            <ArrowLeft size={18} /> <span className="hidden sm:inline">Anterior</span>
          </button>
        </div>
        
        {step < 8 && (
          <button onClick={nextStep} className="bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-6 py-3 rounded-xl font-bold hover:opacity-90 transition-opacity flex items-center gap-2 text-sm">
            Continuar <ArrowRight size={18} />
          </button>
        )}
      </div>
    </div>
  );
};
