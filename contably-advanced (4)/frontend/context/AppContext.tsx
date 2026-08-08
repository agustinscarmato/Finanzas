import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { AppState, Transaction, Goal, Entity, Categories, EmergencyFund, GenericModalState, User, UserProfile, ChatMessage, Investment } from '../types';
import { api } from '../services/api';

interface AppContextType extends AppState {
  setUser: (user: User | null) => void;
  login: (email: string, pass: string) => Promise<void>;
  register: (email: string, pass: string) => Promise<void>;
  logout: () => void;
  upgradeToPremium: () => void;

  setFilterDate: (date: string) => void;
  setTheme: (theme: 'light' | 'dark' | 'auto') => void;
  setCurrentEntityId: (id: string | null) => void;
  setCurrentGoalId: (id: string | null) => void;
  setGlobalTxCategoryFilter: (cat: string) => void;
  
  updateUserProfile: (profile: Partial<UserProfile>) => void;
  toggleTip: (tipId: string) => void;
  addChatMessage: (msg: ChatMessage) => void;
  clearChatHistory: () => void;

  addTransaction: (tx: Transaction) => void;
  updateTransaction: (tx: Transaction) => void;
  deleteTransaction: (id: string) => void;
  handleRecurringException: (originalTxId: string, exceptionDate: string, newTxData: Partial<Transaction>, mode: 'single' | 'future') => void;
  handleEditTransaction: (tx: any) => void;
  
  addGoal: (goal: Goal) => void;
  updateGoal: (goal: Goal) => void;
  deleteGoal: (id: string) => void;
  
  addEntity: (entity: Entity) => void;
  updateEntity: (entity: Entity) => void;
  deleteEntity: (id: string) => void;
  
  updateEmergencyFund: (ef: EmergencyFund) => void;
  
  addCategory: (type: 'income' | 'expense', name: string) => void;
  updateCategory: (type: 'income' | 'expense', oldName: string, newName: string) => void;
  deleteCategory: (type: 'income' | 'expense', name: string) => void;

  addInvestment: (inv: Investment) => void;
  updateInvestment: (inv: Investment) => void;
  deleteInvestment: (id: string) => void;
  
  modalState: { type: string | null; payload?: any };
  openModal: (type: string, payload?: any) => void;
  closeModal: () => void;
  
  genericModal: GenericModalState;
  showConfirm: (title: string, message: string, onConfirm: () => void) => void;
  showPrompt: (title: string, message: string, onConfirm: (val: string) => void, initialValue?: string) => void;
  closeGenericModal: () => void;
  
  toast: { message: string; visible: boolean };
  showToast: (message: string) => void;
}

const defaultState: AppState = {
  user: null,
  userProfile: {
    riskProfile: null,
    onboardingStep: 1,
    completedOnboarding: false
  },
  transactions: [],
  goals: [],
  entities: [],
  categories: {
    income: ['Sueldo', 'Honorarios', 'Ventas', 'Inversiones', 'Otros'],
    expense: ['Alimentación', 'Vivienda', 'Transporte', 'Ocio', 'Salud', 'Servicios', 'Suscripciones', 'Delivery', 'Otros']
  },
  emergencyFund: {
    useRealBaseExpense: true,
    baseExpense: 0,
    targetMonths: 3,
    contribType: 'fixed',
    autoContrib: 0,
    autoContribDate: new Date().toISOString().split('T')[0],
    autoContribPct: 20
  },
  activeTips: [],
  chatHistory: [],
  investments: [],
  theme: 'auto',
  filterDate: new Date().toISOString().slice(0, 7),
  currentEntityId: null,
  currentGoalId: null,
  globalTxCategoryFilter: 'all'
};

const USERS_DB_KEY = 'contably_users_db';
const ACTIVE_SESSION_KEY = 'contably_active_session';

const getInitialState = (): AppState => {
  const session = localStorage.getItem(ACTIVE_SESSION_KEY);
  const currentUser = session ? JSON.parse(session) : null;
  const dataKey = currentUser ? `contably_data_${currentUser.id}` : 'contably_guest_data';
  const saved = localStorage.getItem(dataKey);
  
  if (saved) {
    return { ...defaultState, ...JSON.parse(saved), user: currentUser };
  }
  return { ...defaultState, user: currentUser };
};

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(getInitialState);

  const [modalState, setModalState] = useState<{ type: string | null; payload?: any }>({ type: null });
  const [genericModal, setGenericModal] = useState<GenericModalState>({ isOpen: false, title: '', message: '', type: 'confirm' });
  const [toast, setToast] = useState({ message: '', visible: false });

  // Sincronización con LocalStorage (Caché local)
  useEffect(() => {
    const dataKey = state.user ? `contably_data_${state.user.id}` : 'contably_guest_data';
    const dataToSave = { ...state };
    localStorage.setItem(dataKey, JSON.stringify(dataToSave));
  }, [state]);

  // Cargar transacciones desde la Nube al iniciar sesión
  useEffect(() => {
    if (state.user?.token) {
      api.getTransactions()
        .then(txs => {
          setState(prev => ({ ...prev, transactions: txs }));
        })
        .catch(err => console.error("Error fetching transactions from cloud:", err));
    }
  }, [state.user?.token]);

  useEffect(() => {
    const isDark = state.theme === 'dark' || (state.theme === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [state.theme]);

  const showToast = (message: string) => {
    setToast({ message, visible: true });
    setTimeout(() => setToast({ message: '', visible: false }), 3000);
  };

  const openModal = (type: string, payload?: any) => setModalState({ type, payload });
  const closeModal = () => setModalState({ type: null });

  const showConfirm = (title: string, message: string, onConfirm: () => void) => {
    setGenericModal({ isOpen: true, title, message, type: 'confirm', onConfirm });
  };

  const showPrompt = (title: string, message: string, onConfirm: (val: string) => void, initialValue = '') => {
    setGenericModal({ isOpen: true, title, message, type: 'prompt', initialValue, onConfirm });
  };

  const closeGenericModal = () => setGenericModal(prev => ({ ...prev, isOpen: false }));

  const updateState = (updates: Partial<AppState>) => setState(prev => ({ ...prev, ...updates }));

  // Auth Methods
  const login = async (email: string, pass: string) => {
    try {
      const data = await api.login(email, pass);
      localStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(data.user));
      
      const savedData = localStorage.getItem(`contably_data_${data.user.id}`);
      const newData = savedData ? JSON.parse(savedData) : defaultState;

      setState({ ...defaultState, ...newData, user: data.user });
      showToast('Sesión iniciada correctamente');
    } catch (error: any) {
      throw new Error(error.message || 'Credenciales inválidas');
    }
  };

  const register = async (email: string, pass: string) => {
    try {
      const data = await api.register(email, pass);
      localStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(data.user));

      const guestData = localStorage.getItem('contably_guest_data');
      const newData = guestData ? JSON.parse(guestData) : defaultState;

      setState({ ...defaultState, ...newData, user: data.user });
      showToast('Cuenta creada. Tus datos locales han sido migrados.');
    } catch (error: any) {
      throw new Error(error.message || 'Error al registrar');
    }
  };

  const logout = () => {
    showConfirm('Cerrar Sesión', '¿Estás seguro de que deseas salir? Volverás al modo invitado.', () => {
      localStorage.removeItem(ACTIVE_SESSION_KEY);
      const guestData = localStorage.getItem('contably_guest_data');
      const newData = guestData ? JSON.parse(guestData) : defaultState;
      setState({ ...defaultState, ...newData, user: null });
      showToast('Sesión cerrada');
    });
  };

  const upgradeToPremium = () => {
    setState(prev => {
      if (!prev.user) return prev;
      const updatedUser = { ...prev.user, isPremium: true };
      localStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(updatedUser));
      return { ...prev, user: updatedUser };
    });
    showToast('¡Felicidades! Ahora eres usuario Premium.');
  };

  const handleEditTransaction = (tx: any) => {
    if (tx.isVirtual && tx.originalId) {
      const originalTx = state.transactions.find(t => t.id === tx.originalId);
      if (originalTx) {
        openModal('transaction', { ...originalTx, isVirtual: true, date: tx.date, originalId: tx.originalId });
      }
    } else {
      openModal('transaction', tx);
    }
  };

  const ctx: AppContextType = {
    ...state,
    setUser: (user) => updateState({ user }),
    login,
    register,
    logout,
    upgradeToPremium,

    setFilterDate: (date) => updateState({ filterDate: date }),
    setTheme: (theme) => updateState({ theme }),
    setCurrentEntityId: (id) => updateState({ currentEntityId: id }),
    setCurrentGoalId: (id) => updateState({ currentGoalId: id }),
    setGlobalTxCategoryFilter: (cat) => updateState({ globalTxCategoryFilter: cat }),
    
    updateUserProfile: (profile) => updateState({ userProfile: { ...state.userProfile, ...profile } }),
    
    toggleTip: (tipId) => {
      setState(prev => {
        const isActive = prev.activeTips.includes(tipId);
        return { ...prev, activeTips: isActive ? prev.activeTips.filter(id => id !== tipId) : [...prev.activeTips, tipId] };
      });
    },
    
    addChatMessage: (msg) => setState(prev => ({ ...prev, chatHistory: [...prev.chatHistory, msg] })),
    clearChatHistory: () => updateState({ chatHistory: [] }),

    // CRUD Transacciones con Sincronización a la Nube
    addTransaction: async (tx) => {
      // Optimistic UI Update
      setState(prev => ({ ...prev, transactions: [tx, ...prev.transactions] }));
      showToast('Movimiento registrado');
      
      if (state.user) {
        try {
          await api.createTransaction(tx);
        } catch (e) {
          console.error("Error guardando en la nube:", e);
        }
      }
    },
    updateTransaction: async (tx) => {
      setState(prev => ({ ...prev, transactions: prev.transactions.map(t => t.id === tx.id ? tx : t) }));
      showToast('Movimiento actualizado');
      
      if (state.user) {
        try {
          await api.updateTransaction(tx.id, tx);
        } catch (e) {
          console.error("Error actualizando en la nube:", e);
        }
      }
    },
    deleteTransaction: async (id) => {
      setState(prev => ({ ...prev, transactions: prev.transactions.filter(t => t.id !== id) }));
      showToast('Movimiento eliminado');
      
      if (state.user) {
        try {
          await api.deleteTransaction(id);
        } catch (e) {
          console.error("Error eliminando en la nube:", e);
        }
      }
    },
    handleRecurringException: (originalTxId, exceptionDate, newTxData, mode) => {
      setState(prev => {
        const originalTx = prev.transactions.find(t => t.id === originalTxId);
        if (!originalTx) return prev;

        let newTransactions = [...prev.transactions];

        if (mode === 'single') {
          const skipDates = originalTx.skipDates ? [...originalTx.skipDates, exceptionDate] : [exceptionDate];
          const updatedParent = { ...originalTx, skipDates };
          newTransactions = newTransactions.map(t => t.id === originalTxId ? updatedParent : t);
          
          const newTx = {
            ...(newTxData as Transaction),
            id: Date.now().toString(),
            date: exceptionDate,
            isRecurring: false,
            recurrenceFrequency: null,
            recurrenceEndDate: null,
            parentRecurringId: originalTxId
          };
          newTransactions.unshift(newTx);
          
          if (state.user) {
            api.updateTransaction(originalTxId, updatedParent).catch(console.error);
            api.createTransaction(newTx).catch(console.error);
          }
          showToast('Excepción guardada para este mes');
        } else if (mode === 'future') {
          const editDateObj = new Date(exceptionDate + 'T12:00:00');
          editDateObj.setDate(editDateObj.getDate() - 1);
          const newEndDate = editDateObj.toISOString().split('T')[0];
          
          const updatedParent = { ...originalTx, recurrenceEndDate: newEndDate };
          newTransactions = newTransactions.map(t => t.id === originalTxId ? updatedParent : t);
          
          const newTx = {
            ...(newTxData as Transaction),
            id: Date.now().toString(),
            date: exceptionDate,
            isRecurring: true,
            recurrenceFrequency: originalTx.recurrenceFrequency,
            recurrenceEndDate: originalTx.recurrenceEndDate,
            parentRecurringId: originalTxId
          };
          newTransactions.unshift(newTx);
          
          if (state.user) {
            api.updateTransaction(originalTxId, updatedParent).catch(console.error);
            api.createTransaction(newTx).catch(console.error);
          }
          showToast('Serie actualizada de acá en adelante');
        }
        
        return { ...prev, transactions: newTransactions };
      });
    },
    handleEditTransaction,
    
    addGoal: (goal) => {
      setState(prev => {
        let newTxs = [...prev.transactions];
        if (goal.contribType === 'fixed' && goal.autoContrib && goal.autoContrib > 0 && goal.autoContribDate) {
          const autoTx = {
            id: Date.now().toString() + '_auto',
            type: 'transfer_in' as TransactionType,
            amount: goal.autoContrib,
            desc: 'Aporte Automático ' + goal.name,
            category: null,
            entityId: null,
            goalId: goal.id,
            date: goal.autoContribDate,
            isRecurring: true,
            recurrenceFrequency: 'monthly' as const,
            recurrenceEndDate: null,
            isAutoGoal: true
          };
          newTxs.unshift(autoTx);
          if (state.user) api.createTransaction(autoTx).catch(console.error);
        }
        showToast('Meta creada');
        return { ...prev, goals: [...prev.goals, goal], transactions: newTxs };
      });
    },
    updateGoal: (goal) => {
      setState(prev => {
        let newTxs = [...prev.transactions];
        const autoTxIndex = newTxs.findIndex(tx => tx.isAutoGoal && tx.goalId === goal.id);

        if (goal.contribType === 'fixed' && goal.autoContrib && goal.autoContrib > 0 && goal.autoContribDate) {
          if (autoTxIndex >= 0) {
            const updatedTx = {
              ...newTxs[autoTxIndex],
              amount: goal.autoContrib,
              date: goal.autoContribDate,
              desc: 'Aporte Automático ' + goal.name
            };
            newTxs[autoTxIndex] = updatedTx;
            if (state.user) api.updateTransaction(updatedTx.id, updatedTx).catch(console.error);
          } else {
            const newTx = {
              id: Date.now().toString() + '_auto',
              type: 'transfer_in' as TransactionType,
              amount: goal.autoContrib,
              desc: 'Aporte Automático ' + goal.name,
              category: null,
              entityId: null,
              goalId: goal.id,
              date: goal.autoContribDate,
              isRecurring: true,
              recurrenceFrequency: 'monthly' as const,
              recurrenceEndDate: null,
              isAutoGoal: true
            };
            newTxs.unshift(newTx);
            if (state.user) api.createTransaction(newTx).catch(console.error);
          }
        } else {
          if (autoTxIndex >= 0) {
            const txIdToDelete = newTxs[autoTxIndex].id;
            newTxs = newTxs.filter(tx => !(tx.isAutoGoal && tx.goalId === goal.id));
            if (state.user) api.deleteTransaction(txIdToDelete).catch(console.error);
          }
        }
        showToast('Meta actualizada');
        return { ...prev, goals: prev.goals.map(g => g.id === goal.id ? goal : g), transactions: newTxs };
      });
    },
    deleteGoal: (id) => {
      setState(prev => {
        showToast('Meta eliminada');
        return { 
          ...prev,
          goals: prev.goals.filter(g => g.id !== id),
          transactions: prev.transactions.map(tx => tx.goalId === id ? { ...tx, goalId: null, isAutoGoal: false } : tx)
        };
      });
    },
    
    addEntity: (entity) => {
      setState(prev => ({ ...prev, entities: [...prev.entities, entity] }));
      showToast('Socio agregado');
    },
    updateEntity: (entity) => {
      setState(prev => ({ ...prev, entities: prev.entities.map(e => e.id === entity.id ? entity : e) }));
      showToast('Socio actualizado');
    },
    deleteEntity: (id) => {
      setState(prev => {
        showToast('Socio eliminado');
        return { 
          ...prev,
          entities: prev.entities.filter(e => e.id !== id),
          transactions: prev.transactions.map(tx => tx.entityId === id ? { ...tx, entityId: null } : tx)
        };
      });
    },
    
    updateEmergencyFund: (ef) => {
      setState(prev => {
        let newTxs = [...prev.transactions];
        const autoTxIndex = newTxs.findIndex(tx => tx.isAutoEF);
        
        if (ef.contribType === 'fixed' && ef.autoContrib > 0) {
          if (autoTxIndex >= 0) {
            const updatedTx = { ...newTxs[autoTxIndex], amount: ef.autoContrib, date: ef.autoContribDate };
            newTxs[autoTxIndex] = updatedTx;
            if (state.user) api.updateTransaction(updatedTx.id, updatedTx).catch(console.error);
          } else {
            const newTx = {
              id: Date.now().toString(),
              type: 'transfer_in' as TransactionType,
              amount: ef.autoContrib,
              desc: 'Aporte Automático Fijo',
              category: null,
              entityId: null,
              goalId: 'emergency',
              date: ef.autoContribDate,
              isRecurring: true,
              recurrenceFrequency: 'monthly' as const,
              recurrenceEndDate: null,
              isAutoEF: true
            };
            newTxs.unshift(newTx);
            if (state.user) api.createTransaction(newTx).catch(console.error);
          }
        } else {
          if (autoTxIndex >= 0) {
            const txIdToDelete = newTxs[autoTxIndex].id;
            newTxs = newTxs.filter(tx => !tx.isAutoEF);
            if (state.user) api.deleteTransaction(txIdToDelete).catch(console.error);
          }
        }
        return { ...prev, emergencyFund: ef, transactions: newTxs };
      });
    },
    
    addCategory: (type, name) => {
      setState(prev => {
        if (!prev.categories[type].includes(name)) {
          showToast('Categoría añadida');
          return { ...prev, categories: { ...prev.categories, [type]: [...prev.categories[type], name] } };
        }
        return prev;
      });
    },
    updateCategory: (type, oldName, newName) => {
      setState(prev => {
        showToast('Categoría actualizada');
        return {
          ...prev,
          categories: { ...prev.categories, [type]: prev.categories[type].map(c => c === oldName ? newName : c) },
          transactions: prev.transactions.map(tx => tx.category === oldName ? { ...tx, category: newName } : tx)
        };
      });
    },
    deleteCategory: (type, name) => {
      setState(prev => {
        showToast('Categoría eliminada');
        return {
          ...prev,
          categories: { ...prev.categories, [type]: prev.categories[type].filter(c => c !== name) },
          transactions: prev.transactions.map(tx => tx.category === name ? { ...tx, category: null } : tx)
        };
      });
    },

    addInvestment: (inv) => {
      setState(prev => ({ ...prev, investments: [inv, ...prev.investments] }));
      showToast('Inversión registrada');
    },
    updateInvestment: (inv) => {
      setState(prev => ({ ...prev, investments: prev.investments.map(i => i.id === inv.id ? inv : i) }));
      showToast('Inversión actualizada');
    },
    deleteInvestment: (id) => {
      setState(prev => ({ ...prev, investments: prev.investments.filter(i => i.id !== id) }));
      showToast('Inversión eliminada');
    },
    
    modalState, openModal, closeModal,
    genericModal, showConfirm, showPrompt, closeGenericModal,
    toast, showToast
  };

  return <AppContext.Provider value={ctx}>{children}</AppContext.Provider>;
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useAppContext must be used within AppProvider');
  return context;
};
