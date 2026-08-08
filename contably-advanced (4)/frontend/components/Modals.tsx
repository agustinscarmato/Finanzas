import React, { useState, useEffect } from 'react';
import { useAppContext } from '../context/AppContext';
import { X, Trash2, AlertTriangle, Edit3, Loader2, CheckCircle2, Crown, Check } from 'lucide-react';
import { TransactionType } from '../types';
import { ASSETS, fetchAssetPrice } from '../utils/marketApi';
import { formatMoney } from '../utils/finance';
import { api } from '../services/api';

export const Modals: React.FC = () => {
  const { modalState, closeModal, genericModal, closeGenericModal } = useAppContext();

  return (
    <>
      {modalState.type && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-end md:items-center justify-center backdrop-blur-sm p-0 md:p-4 animate-fade-in">
          {modalState.type === 'transaction' && <TransactionModal payload={modalState.payload} onClose={closeModal} />}
          {modalState.type === 'entity' && <EntityModal payload={modalState.payload} onClose={closeModal} />}
          {modalState.type === 'goal' && <GoalModal payload={modalState.payload} onClose={closeModal} />}
          {modalState.type === 'auth' && <AuthModal payload={modalState.payload} onClose={closeModal} />}
          {modalState.type === 'investment' && <InvestmentModal payload={modalState.payload} onClose={closeModal} />}
          {modalState.type === 'premium' && <PremiumModal onClose={closeModal} />}
        </div>
      )}
      
      {genericModal.isOpen && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center backdrop-blur-sm p-4 animate-fade-in">
          <GenericModal />
        </div>
      )}
    </>
  );
};

const PremiumModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { showToast, user } = useAppContext();
  const [loading, setLoading] = useState(false);

  const handleMercadoPagoCheckout = async () => {
    setLoading(true);
    const accessToken = 'APP_USR-6132844381724931-080517-a65c9d217f6374e56b956c1333b56b89-1274924946';
    const userEmail = user?.email || 'cliente.contably@gmail.com';

    const preferenceData = {
      items: [
        {
          id: 'contably-premium',
          title: 'Contably Premium - Suscripción Mensual',
          quantity: 1,
          unit_price: 1500,
          currency_id: 'ARS'
        }
      ],
      payer: {
        email: userEmail
      },
      back_urls: {
        success: 'https://genai-app-contablyreactspa-1-1785941319984-788900103164.us-central1.run.app/?subscription=success',
        failure: 'https://genai-app-contablyreactspa-1-1785941319984-788900103164.us-central1.run.app/?subscription=failure',
        pending: 'https://genai-app-contablyreactspa-1-1785941319984-788900103164.us-central1.run.app/?subscription=pending'
      },
      auto_return: 'approved'
    };

    try {
      let initPoint = null;
      
      // 1. Intenta consulta al backend interno
      try {
        const backendRes = await fetch('/api/checkout/create-preference', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: userEmail })
        });
        if (backendRes.ok) {
          const bData = await backendRes.json();
          if (bData.init_point) initPoint = bData.init_point;
        }
      } catch (e) {
        console.warn('Backend interno no disponible, usando fallback directo API MP:', e);
      }

      // 2. Fallback Fail-Safe: Consulta directa a Mercado Pago API si el backend estático no responde
      if (!initPoint) {
        const mpRes = await fetch('https://api.mercadopago.com/checkout/preferences', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(preferenceData)
        });
        
        const mpData = await mpRes.json();
        initPoint = mpData.init_point || mpData.sandbox_init_point;
      }

      if (initPoint) {
        // Abre el checkout oficial de Mercado Pago en una nueva pestaña limpia
        window.open(initPoint, '_blank');
        onClose();
      } else {
        showToast('No se pudo generar el enlace de cobro de Mercado Pago.');
      }
    } catch (error) {
      console.error('Error al procesar suscripción:', error);
      showToast('Error al conectar con Mercado Pago.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-md overflow-hidden flex flex-col">
      <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50 flex-shrink-0">
        <h3 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2">
          <Crown className="text-amber-500" size={20} /> Contably Premium
        </h3>
        <button onClick={onClose} className="text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 p-2 rounded-full"><X size={20}/></button>
      </div>
      <div className="p-6 overflow-y-auto no-scrollbar flex-1">
        <div className="text-center mb-6">
          <h4 className="text-3xl font-bold text-slate-900 dark:text-white mb-1">ARS $1.500 <span className="text-sm text-slate-500 font-medium">/ mes</span></h4>
          <p className="text-sm text-slate-500 dark:text-slate-400">Suscripción mensual recurrente. Cancela cuando quieras.</p>
        </div>

        <div className="space-y-3 mb-6">
          <div className="flex items-start gap-3">
            <Check className="text-emerald-500 flex-shrink-0 mt-0.5" size={18} />
            <p className="text-sm text-slate-700 dark:text-slate-300">Acceso ilimitado al Asistente IA Financiero.</p>
          </div>
          <div className="flex items-start gap-3">
            <Check className="text-emerald-500 flex-shrink-0 mt-0.5" size={18} />
            <p className="text-sm text-slate-700 dark:text-slate-300">Sincronización automática de datos en la nube.</p>
          </div>
          <div className="flex items-start gap-3">
            <Check className="text-emerald-500 flex-shrink-0 mt-0.5" size={18} />
            <p className="text-sm text-slate-700 dark:text-slate-300">Reportes y análisis de ahorro avanzado.</p>
          </div>
          <div className="flex items-start gap-3">
            <Check className="text-emerald-500 flex-shrink-0 mt-0.5" size={18} />
            <p className="text-sm text-slate-700 dark:text-slate-300">Acceso anticipado al nuevo módulo de Inversiones.</p>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
          <button 
            onClick={handleMercadoPagoCheckout} 
            disabled={loading}
            className="w-full bg-[#009EE3] hover:bg-[#008CDB] text-white font-bold py-4 rounded-xl transition-colors shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 size={20} className="animate-spin" /> Redirigiendo a Mercado Pago...
              </>
            ) : (
              'Suscribirme con Mercado Pago'
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

const AuthModal: React.FC<{ payload: any, onClose: () => void }> = ({ payload, onClose }) => {
  const { login, register, showToast } = useAppContext();
  const [mode, setMode] = useState<'login' | 'register'>(payload?.mode || 'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === 'register') {
        const passRegex = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[@$!%*#?&])[A-Za-z\d@$!%*#?&]{8,}$/;
        if (!passRegex.test(password)) {
          showToast('La contraseña debe tener 8+ caracteres, letras, números y símbolos.');
          setLoading(false);
          return;
        }
        await register(email, password);
        onClose();
      } else {
        await login(email, password);
        onClose();
      }
    } catch (error: any) {
      showToast(error.message || 'Error en la autenticación');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-t-3xl md:rounded-3xl w-full max-w-sm overflow-hidden">
      <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
        <h3 className="text-lg font-bold text-slate-800 dark:text-white">{mode === 'login' ? 'Iniciar Sesión' : 'Crear Cuenta'}</h3>
        <button onClick={onClose} className="text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 p-2 rounded-full"><X size={20}/></button>
      </div>
      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        <div>
          <label className="block text-xs font-bold text-slate-50 mb-1">Correo Electrónico</label>
          <input type="email" required value={email} onChange={e => setEmail(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border-0 rounded-xl p-3.5 focus:ring-2 focus:ring-brand-500 outline-none text-sm font-medium dark:text-white" placeholder="ejemplo@correo.com" />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">Contraseña</label>
          <input type="password" required value={password} onChange={e => setPassword(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border-0 rounded-xl p-3.5 focus:ring-2 focus:ring-brand-500 outline-none text-sm font-medium dark:text-white" placeholder="••••••••" />
          {mode === 'register' && <p className="text-[10px] text-slate-400 mt-1">Mínimo 8 caracteres, con letras, números y símbolos.</p>}
        </div>
        
        <button type="submit" disabled={loading} className="w-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold py-3.5 rounded-xl transition-colors mt-2 disabled:opacity-50">
          {loading ? 'Procesando...' : (mode === 'login' ? 'Ingresar' : 'Registrarme')}
        </button>
        
        <p className="text-xs text-center text-slate-500 mt-4">
          {mode === 'login' ? '¿No tienes cuenta? ' : '¿Ya tienes cuenta? '}
          <button type="button" onClick={() => setMode(mode === 'login' ? 'register' : 'login')} className="font-bold text-brand-600 dark:text-brand-400 hover:underline">
            {mode === 'login' ? 'Regístrate' : 'Inicia Sesión'}
          </button>
        </p>
      </form>
    </div>
  );
};

const GenericModal: React.FC = () => {
  const { genericModal, closeGenericModal } = useAppContext();
  const [inputValue, setInputValue] = useState(genericModal.initialValue || '');

  const handleConfirm = () => {
    if (genericModal.onConfirm) {
      if (genericModal.type === 'prompt') genericModal.onConfirm(inputValue);
      else genericModal.onConfirm();
    }
    closeGenericModal();
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-sm overflow-hidden">
      <div className="p-6">
        <div className={`w-12 h-12 rounded-full flex items-center justify-center text-2xl mb-4 ${genericModal.type === 'confirm' ? 'bg-rose-50 text-rose-500 dark:bg-rose-500/20 dark:text-rose-400' : 'bg-brand-50 text-brand-500 dark:bg-brand-500/20 dark:text-brand-400'}`}>
          {genericModal.type === 'confirm' ? <AlertTriangle size={24} /> : <Edit3 size={24} />}
        </div>
        <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-2">{genericModal.title}</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">{genericModal.message}</p>
        
        {genericModal.type === 'prompt' && (
          <div className="mb-6">
            <input type="text" value={inputValue} onChange={e => setInputValue(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border-0 rounded-xl p-3.5 focus:ring-2 focus:ring-brand-500 outline-none text-sm font-medium dark:text-white" autoFocus />
          </div>
        )}

        <div className="flex gap-2">
          <button onClick={closeGenericModal} className="flex-1 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold py-3 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">Cancelar</button>
          <button onClick={handleConfirm} className={`flex-1 font-bold py-3 rounded-xl transition-colors text-white ${genericModal.type === 'confirm' ? 'bg-rose-600 hover:bg-rose-700' : 'bg-brand-600 hover:bg-brand-700'}`}>
            {genericModal.type === 'confirm' ? 'Confirmar' : 'Guardar'}
          </button>
        </div>
      </div>
    </div>
  );
};

const TransactionModal: React.FC<{ payload: any, onClose: () => void }> = ({ payload, onClose }) => {
  const { addTransaction, updateTransaction, handleRecurringException, categories, entities, goals, openModal, showToast } = useAppContext();
  const isEdit = !!payload?.id;
  const isVirtualEdit = !!payload?.isVirtual;
  
  const [type, setType] = useState<TransactionType>(payload?.type || 'expense');
  const [amount, setAmount] = useState(payload?.amount || '');
  const [desc, setDesc] = useState(payload?.desc || '');
  const [date, setDate] = useState(payload?.date || new Date().toISOString().split('T')[0]);
  const [category, setCategory] = useState(payload?.category || (categories.expense[0] || ''));
  const [entityId, setEntityId] = useState(payload?.entityId || '');
  const [goalId, setGoalId] = useState(payload?.goalId || '');
  const [isRecurring, setIsRecurring] = useState(payload?.isRecurring || false);
  const [freq, setFreq] = useState<'monthly'|'weekly'|'daily'>(payload?.recurrenceFrequency || 'monthly');
  const [endDate, setEndDate] = useState(payload?.recurrenceEndDate || '');

  const [recurrencePrompt, setRecurrencePrompt] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    let parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      showToast('El monto debe ser mayor a 0.');
      return;
    }
    
    if (parsedAmount > 999999999) {
      showToast('El monto ingresado es demasiado alto. Se ha limitado al máximo permitido.');
      parsedAmount = 999999999;
    }

    if (isVirtualEdit && !recurrencePrompt) {
      setRecurrencePrompt(true);
      return;
    }

    const txData = {
      type,
      amount: parsedAmount,
      desc,
      date,
      category: (type === 'income' || type === 'expense') ? category : null,
      entityId: (type === 'debt_given' || type === 'debt_taken') ? entityId : null,
      goalId: (type === 'transfer_in' || type === 'transfer_out') ? goalId : null,
      isRecurring,
      recurrenceFrequency: isRecurring ? freq : null,
      recurrenceEndDate: (isRecurring && endDate) ? endDate : null
    };

    if (isEdit && !isVirtualEdit) {
      updateTransaction({ ...txData, id: payload.id } as any);
    } else if (!isEdit) {
      addTransaction({ ...txData, id: Date.now().toString() } as any);
    }
    onClose();
  };

  const handleException = (mode: 'single' | 'future') => {
    let parsedAmount = parseFloat(amount);
    if (parsedAmount > 999999999) parsedAmount = 999999999;

    const txData = {
      type,
      amount: parsedAmount,
      desc,
      category: (type === 'income' || type === 'expense') ? category : null,
      entityId: (type === 'debt_given' || type === 'debt_taken') ? entityId : null,
      goalId: (type === 'transfer_in' || type === 'transfer_out') ? goalId : null,
    };

    handleRecurringException(payload.originalId, date, txData, mode);
    onClose();
  };

  const handleEntityChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    if (e.target.value === 'NEW_ENTITY') {
      onClose();
      setTimeout(() => openModal('entity'), 300);
    } else {
      setEntityId(e.target.value);
    }
  };

  const handleGoalChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    if (e.target.value === 'NEW_GOAL') {
      onClose();
      setTimeout(() => openModal('goal'), 300);
    } else {
      setGoalId(e.target.value);
    }
  };

  const isTransfer = type === 'transfer_in' || type === 'transfer_out';
  const isDebt = type === 'debt_given' || type === 'debt_taken';

  if (recurrencePrompt) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-sm overflow-hidden">
        <div className="p-6">
          <div className="w-12 h-12 rounded-full flex items-center justify-center text-2xl mb-4 bg-brand-50 text-brand-500 dark:bg-brand-500/20 dark:text-brand-400">
            <Edit3 size={24} />
          </div>
          <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-2">Modificar Movimiento Recurrente</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">Estás editando una instancia de un movimiento fijo. ¿Cómo deseas aplicar este cambio?</p>
          
          <div className="flex flex-col gap-3">
            <button onClick={() => handleException('single')} className="w-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold py-3 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
              Solo este mes
            </button>
            <button onClick={() => handleException('future')} className="w-full bg-brand-600 hover:bg-brand-700 text-white font-bold py-3 rounded-xl transition-colors">
              De acá en adelante
            </button>
            <button onClick={() => setRecurrencePrompt(false)} className="w-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 font-bold py-2 mt-2 text-sm">
              Cancelar
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-slate-900 rounded-t-3xl md:rounded-3xl w-full max-w-md overflow-hidden">
      <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
        <h3 className="text-lg font-bold text-slate-800 dark:text-white">{isEdit ? 'Editar Movimiento' : 'Registrar Movimiento'}</h3>
        <button onClick={onClose} className="text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 p-2 rounded-full"><X size={20}/></button>
      </div>
      <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto no-scrollbar">
        <div className="flex p-1 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-x-auto no-scrollbar">
          {['income', 'expense', 'debt_given', 'debt_taken', 'transfer_in'].map(t => (
            <button key={t} type="button" onClick={() => setType(t as TransactionType)} className={`flex-1 min-w-[80px] py-2 text-xs font-semibold rounded-lg transition-all ${type === t || (t === 'transfer_in' && isTransfer) ? 'bg-white dark:bg-slate-700 shadow-sm text-slate-800 dark:text-white' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'}`}>
              {t === 'income' ? 'Ingreso' : t === 'expense' ? 'Gasto' : t === 'debt_given' ? 'A Favor' : t === 'debt_taken' ? 'En Contra' : 'A Meta'}
            </button>
          ))}
        </div>

        {isTransfer && (
          <div className="flex justify-center mt-2">
            <div className="bg-slate-100 dark:bg-slate-800 p-1 rounded-lg flex gap-1">
              <button type="button" onClick={() => setType('transfer_in')} className={`px-3 py-1 text-xs font-bold rounded-md ${type === 'transfer_in' ? 'bg-amber-200 text-amber-800' : 'text-slate-500'}`}>Ingresar a Meta</button>
              <button type="button" onClick={() => setType('transfer_out')} className={`px-3 py-1 text-xs font-bold rounded-md ${type === 'transfer_out' ? 'bg-amber-200 text-amber-800' : 'text-slate-500'}`}>Retirar de Meta</button>
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">Monto ($)</label>
          <input type="number" required value={amount} onChange={e => setAmount(e.target.value)} className="w-full text-3xl font-bold bg-white dark:bg-slate-900 border-2 border-slate-100 dark:border-slate-800 rounded-xl p-3 focus:border-brand-500 outline-none dark:text-white" placeholder="0.00" step="0.01" />
        </div>
        
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">Descripción</label>
          <input type="text" required value={desc} onChange={e => setDesc(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border-0 rounded-xl p-3.5 focus:ring-2 focus:ring-brand-500 outline-none text-sm font-medium dark:text-white" />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">{isDebt ? 'Socio' : isTransfer ? 'Meta' : 'Categoría'}</label>
            {(!isDebt && !isTransfer) && (
              <select value={category} onChange={e => setCategory(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border-0 rounded-xl p-3.5 outline-none text-sm font-medium dark:text-white">
                {categories[type as 'income'|'expense']?.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            )}
            {isDebt && (
              <select required value={entityId} onChange={handleEntityChange} className="w-full bg-slate-50 dark:bg-slate-800 border-0 rounded-xl p-3.5 outline-none text-sm font-medium dark:text-white">
                <option value="" disabled>Seleccionar...</option>
                {entities.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                <option disabled>──────────</option>
                <option value="NEW_ENTITY" className="font-bold text-brand-600">+ Crear nuevo socio...</option>
              </select>
            )}
            {isTransfer && (
              <select required value={goalId} onChange={handleGoalChange} className="w-full bg-slate-50 dark:bg-slate-800 border-0 rounded-xl p-3.5 outline-none text-sm font-medium dark:text-white">
                <option value="" disabled>Seleccionar...</option>
                <option value="emergency">🛡️ Fondo de Emergencia</option>
                {goals.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                <option disabled>──────────</option>
                <option value="NEW_GOAL" className="font-bold text-amber-600">+ Crear nueva meta...</option>
              </select>
            )}
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">Fecha</label>
            <input type="date" required value={date} onChange={e => setDate(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border-0 rounded-xl p-3.5 outline-none text-sm font-medium dark:text-white" />
          </div>
        </div>

        <div className="mt-4 p-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 rounded-xl">
          <div className="flex items-center justify-between">
            <label className="text-sm font-bold text-slate-700 dark:text-slate-200 cursor-pointer">¿Es recurrente?</label>
            <input type="checkbox" checked={isRecurring} onChange={e => setIsRecurring(e.target.checked)} disabled={isVirtualEdit} className="w-5 h-5 accent-brand-500" />
          </div>
          {isRecurring && (
            <div className="space-y-3 mt-3 pt-3 border-t border-slate-200 dark:border-slate-700">
              <select value={freq} onChange={e => setFreq(e.target.value as any)} disabled={isVirtualEdit} className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-3 text-sm dark:text-white">
                <option value="monthly">Mensual</option>
                <option value="weekly">Semanal</option>
                <option value="daily">Diaria</option>
              </select>
              <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} disabled={isVirtualEdit} className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-3 text-sm dark:text-white" />
            </div>
          )}
        </div>

        <button type="submit" className="w-full bg-brand-600 hover:bg-brand-700 text-white font-bold py-4 rounded-xl mt-4 transition-colors shadow-md text-lg">Guardar Movimiento</button>
      </form>
    </div>
  );
};

const EntityModal: React.FC<{ payload: any, onClose: () => void }> = ({ payload, onClose }) => {
  const { addEntity, updateEntity, deleteEntity, showConfirm } = useAppContext();
  const isEdit = !!payload?.id;
  const [name, setName] = useState(payload?.name || '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isEdit) updateEntity({ id: payload.id, name });
    else addEntity({ id: Date.now().toString(), name });
    onClose();
  };

  const handleDelete = () => {
    showConfirm('Eliminar Socio', '¿Estás seguro de eliminar este socio? Los movimientos asociados perderán su referencia.', () => {
      deleteEntity(payload.id);
      onClose();
    });
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-sm overflow-hidden">
      <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
        <h3 className="text-lg font-bold text-slate-800 dark:text-white">{isEdit ? 'Editar Socio' : 'Nuevo Socio'}</h3>
        <button onClick={onClose} className="text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 p-2 rounded-full"><X size={20}/></button>
      </div>
      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">Nombre</label>
          <input type="text" required value={name} onChange={e => setName(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border-0 rounded-xl p-3.5 outline-none text-sm font-medium dark:text-white" placeholder="Ej: Carlos Socio" />
        </div>
        <div className="flex gap-2 mt-2">
          <button type="submit" className="flex-1 bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold py-3.5 rounded-xl">Guardar</button>
          {isEdit && (
            <button type="button" onClick={handleDelete} className="bg-rose-100 dark:bg-rose-500/20 text-rose-600 dark:text-rose-400 font-bold py-3.5 px-4 rounded-xl"><Trash2 size={20}/></button>
          )}
        </div>
      </form>
    </div>
  );
};

const GoalModal: React.FC<{ payload: any, onClose: () => void }> = ({ payload, onClose }) => {
  const { addGoal, updateGoal, addTransaction } = useAppContext();
  const isEdit = !!payload?.id;
  
  const [name, setName] = useState(payload?.name || '');
  const [target, setTarget] = useState(payload?.target || '');
  const [type, setType] = useState(payload?.type || 'General');
  const [calcMode, setCalcMode] = useState<'amount'|'date'>(payload?.calcMode || 'amount');
  const [contribType, setContribType] = useState<'fixed'|'pct'>(payload?.contribType || 'fixed');
  const [autoContrib, setAutoContrib] = useState(payload?.autoContrib || '');
  const [autoContribDate, setAutoContribDate] = useState(payload?.autoContribDate || new Date().toISOString().split('T')[0]);
  const [autoContribPct, setAutoContribPct] = useState(payload?.autoContribPct || 20);
  const [deadline, setDeadline] = useState(payload?.deadline || '');
  const [initial, setInitial] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const goalId = isEdit ? payload.id : Date.now().toString();
    
    let finalAutoContrib = null;
    if (calcMode === 'amount' && contribType === 'fixed') {
      finalAutoContrib = parseFloat(autoContrib) || null;
    } else if (calcMode === 'date' && deadline) {
      const dlDate = new Date(deadline + '-01T12:00:00');
      const now = new Date();
      let monthsDiff = (dlDate.getFullYear() - now.getFullYear()) * 12;
      monthsDiff -= now.getMonth();
      monthsDiff += dlDate.getMonth();
      
      let currentBal = parseFloat(initial) || 0; // Simplified for creation
      let missing = parseFloat(target) - currentBal;
      if (monthsDiff > 0 && missing > 0) finalAutoContrib = missing / monthsDiff;
    }

    const goal = {
      id: goalId,
      name,
      target: parseFloat(target),
      type,
      calcMode,
      contribType,
      autoContrib: finalAutoContrib,
      autoContribPct: (calcMode === 'amount' && contribType === 'pct') ? autoContribPct : null,
      autoContribDate: (calcMode === 'amount' && contribType === 'fixed') ? autoContribDate : null,
      deadline: calcMode === 'date' ? deadline : null,
      color: payload?.color || 'bg-brand-500'
    };
    
    if (isEdit) updateGoal(goal);
    else {
      addGoal(goal);
      if (parseFloat(initial) > 0) {
        addTransaction({
          id: Date.now().toString() + '1',
          type: 'transfer_in',
          amount: parseFloat(initial),
          desc: 'Aporte Inicial',
          category: null,
          entityId: null,
          goalId: goalId,
          date: new Date().toISOString().split('T')[0],
          isRecurring: false,
          recurrenceFrequency: null,
          recurrenceEndDate: null
        });
      }
    }
    onClose();
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-md overflow-hidden my-8">
      <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
        <h3 className="text-lg font-bold text-slate-800 dark:text-white">{isEdit ? 'Editar Meta' : 'Crear Meta'}</h3>
        <button onClick={onClose} className="text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 p-2 rounded-full"><X size={20}/></button>
      </div>
      <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto no-scrollbar">
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">Nombre de la Meta</label>
          <input type="text" required value={name} onChange={e => setName(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border-0 rounded-xl p-3.5 outline-none text-sm font-bold dark:text-white" placeholder="Ej: Viaje a Japón" />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">Monto Objetivo ($)</label>
          <input type="number" required value={target} onChange={e => setTarget(e.target.value)} className="w-full bg-white dark:bg-slate-900 border-2 border-slate-100 dark:border-slate-800 rounded-xl p-3 outline-none text-xl font-bold dark:text-white" placeholder="0.00" />
        </div>
        {!isEdit && (
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">Aporte inicial ($)</label>
            <input type="number" value={initial} onChange={e => setInitial(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border-0 rounded-xl p-3 outline-none text-sm font-medium dark:text-white" placeholder="0.00" />
          </div>
        )}
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-2 uppercase">Modo de Cálculo</label>
          <select value={calcMode} onChange={e => setCalcMode(e.target.value as any)} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3 outline-none text-sm font-bold mb-3 dark:text-white">
            <option value="amount">Sé cuánto ahorro por mes</option>
            <option value="date">Sé para cuándo lo quiero</option>
          </select>

          {calcMode === 'amount' ? (
            <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 p-3 rounded-xl">
              <div className="flex gap-2 mb-3 bg-slate-200/60 dark:bg-slate-800 p-1 rounded-lg">
                <button type="button" onClick={() => setContribType('fixed')} className={`flex-1 text-xs font-bold py-1.5 rounded-md transition-all ${contribType === 'fixed' ? 'bg-white dark:bg-slate-700 shadow-sm text-brand-700 dark:text-white' : 'text-slate-500'}`}>Monto Fijo</button>
                <button type="button" onClick={() => setContribType('pct')} className={`flex-1 text-xs font-bold py-1.5 rounded-md transition-all ${contribType === 'pct' ? 'bg-white dark:bg-slate-700 shadow-sm text-brand-700 dark:text-white' : 'text-slate-500'}`}>Porcentaje</button>
              </div>
              {contribType === 'fixed' ? (
                <div className="flex flex-col gap-3">
                  <input type="number" value={autoContrib} onChange={e => setAutoContrib(e.target.value)} className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-2.5 outline-none text-sm font-medium dark:text-white" placeholder="Monto mensual ($)" />
                  <input type="date" value={autoContribDate} onChange={e => setAutoContribDate(e.target.value)} className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-2.5 outline-none text-sm font-medium dark:text-white" />
                </div>
              ) : (
                <div className="flex items-center gap-3 bg-white dark:bg-slate-900 rounded-lg p-2 border border-slate-200 dark:border-slate-700">
                  <input type="range" min="1" max="100" value={autoContribPct} onChange={e => setAutoContribPct(parseInt(e.target.value))} className="flex-1 accent-brand-500" />
                  <span className="text-sm font-bold w-12 text-right dark:text-white">{autoContribPct}%</span>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 p-3 rounded-xl">
              <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase">Fecha Límite Deseada</label>
              <input type="month" value={deadline} onChange={e => setDeadline(e.target.value)} className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-2.5 outline-none text-sm font-medium dark:text-white" />
            </div>
          )}
        </div>
        <button type="submit" className="w-full bg-brand-500 text-white font-bold py-3.5 rounded-xl mt-4 hover:bg-brand-600 transition-colors shadow-md text-lg">Guardar Meta</button>
      </form>
    </div>
  );
};

const InvestmentModal: React.FC<{ payload: any, onClose: () => void }> = ({ payload, onClose }) => {
  const { addInvestment, updateInvestment, deleteInvestment, showConfirm, showToast } = useAppContext();
  const isEdit = !!payload?.id;
  
  const [ticker, setTicker] = useState(payload?.ticker || 'AAPL.BA');
  const [quantity, setQuantity] = useState(payload?.quantity || '');
  const [purchasePrice, setPurchasePrice] = useState(payload?.purchasePrice || '');
  const [date, setDate] = useState(payload?.date || new Date().toISOString().split('T')[0]);
  
  const [loadingPrice, setLoadingPrice] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const loadPrice = async () => {
      setLoadingPrice(true);
      try {
        const price = await fetchAssetPrice(ticker, date);
        if (isMounted) {
          setPurchasePrice(price.toFixed(2));
        }
      } catch (error) {
        if (isMounted) showToast('Error al obtener el precio del mercado.');
      } finally {
        if (isMounted) setLoadingPrice(false);
      }
    };
    loadPrice();
    return () => { isMounted = false; };
  }, [ticker, date]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const pPrice = parseFloat(purchasePrice);

    const assetDef = ASSETS.find(a => a.ticker === ticker);
    if (!assetDef) return;

    const inv = {
      id: isEdit ? payload.id : Date.now().toString(),
      type: assetDef.type,
      ticker,
      name: assetDef.name,
      quantity: parseFloat(quantity),
      purchasePrice: pPrice,
      currentPrice: pPrice,
      currency: assetDef.currency,
      date
    };
    if (isEdit) updateInvestment(inv);
    else addInvestment(inv);
    onClose();
  };

  const handleDelete = () => {
    showConfirm('Eliminar Inversión', '¿Estás seguro de eliminar este activo de tu portafolio?', () => {
      deleteInvestment(payload.id);
      onClose();
    });
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-md overflow-hidden">
      <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
        <h3 className="text-lg font-bold text-slate-800 dark:text-white">{isEdit ? 'Editar Inversión' : 'Registrar Inversión'}</h3>
        <button onClick={onClose} className="text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 p-2 rounded-full"><X size={20}/></button>
      </div>
      <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto no-scrollbar">
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">Activo</label>
          <select value={ticker} onChange={e => setTicker(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border-0 rounded-xl p-3.5 outline-none text-sm font-medium dark:text-white">
            <optgroup label="CEDEARs">
              {ASSETS.filter(a => a.type === 'CEDEARs').map(a => <option key={a.ticker} value={a.ticker}>{a.name} ({a.ticker})</option>)}
            </optgroup>
            <optgroup label="Acciones Locales">
              {ASSETS.filter(a => a.type === 'Acciones').map(a => <option key={a.ticker} value={a.ticker}>{a.name} ({a.ticker})</option>)}
            </optgroup>
            <optgroup label="Bonos">
              {ASSETS.filter(a => a.type === 'Bonos').map(a => <option key={a.ticker} value={a.ticker}>{a.name} ({a.ticker})</option>)}
            </optgroup>
            <optgroup label="Cripto / Dólar">
              {ASSETS.filter(a => ['Cripto', 'Dólar MEP', 'Dólar CCL'].includes(a.type)).map(a => <option key={a.ticker} value={a.ticker}>{a.name} ({a.ticker})</option>)}
            </optgroup>
          </select>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">Cantidad</label>
            <input type="number" required value={quantity} onChange={e => setQuantity(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border-0 rounded-xl p-3.5 outline-none text-sm font-medium dark:text-white" placeholder="0.00" step="0.000001" />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">Fecha de Compra</label>
            <input type="date" required value={date} onChange={e => setDate(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border-0 rounded-xl p-3.5 outline-none text-sm font-medium dark:text-white" />
          </div>
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1 uppercase flex items-center gap-2">
            Precio Compra
            {loadingPrice && <Loader2 size={12} className="animate-spin text-brand-500" />}
          </label>
          <div className="relative">
            <input type="number" readOnly value={purchasePrice} className="w-full bg-slate-100 dark:bg-slate-800/50 border-0 rounded-xl p-3.5 outline-none text-sm font-bold text-slate-500 dark:text-slate-400 cursor-not-allowed" placeholder="0.00" />
            {!loadingPrice && purchasePrice && (
              <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 px-2 py-1 rounded-md">
                <CheckCircle2 size={12} /> Verificado
              </div>
            )}
          </div>
        </div>
        
        <div className="flex gap-2 mt-4">
          <button type="submit" disabled={loadingPrice} className="flex-1 bg-brand-600 hover:bg-brand-700 text-white font-bold py-3.5 rounded-xl transition-colors shadow-md disabled:opacity-50">Guardar</button>
          {isEdit && (
            <button type="button" onClick={handleDelete} className="bg-rose-100 dark:bg-rose-500/20 text-rose-600 dark:text-rose-400 font-bold py-3.5 px-4 rounded-xl"><Trash2 size={20}/></button>
          )}
        </div>
      </form>
    </div>
  );
};
