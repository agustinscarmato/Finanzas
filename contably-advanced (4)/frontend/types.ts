export type TransactionType = 'income' | 'expense' | 'debt_given' | 'debt_taken' | 'transfer_in' | 'transfer_out';

export interface User {
  id: string;
  email: string;
  avatarUrl?: string;
  token: string;
}

export interface UserProfile {
  riskProfile: 'Conservador' | 'Moderado' | 'Agresivo' | null;
  onboardingStep: number;
  completedOnboarding: boolean;
  planGoalAmount?: number;
  planGoalMonths?: number;
  planMonthlyContrib?: number;
  planTNA?: number;
  planPortfolio?: { pesos: number; usd: number; fixed: number; variable: number };
  planReminder?: string;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  desc: string;
  category: string | null;
  entityId: string | null;
  goalId: string | null;
  date: string;
  isRecurring: boolean;
  recurrenceFrequency: 'monthly' | 'weekly' | 'daily' | null;
  recurrenceEndDate: string | null;
  isAutoEF?: boolean;
  isAutoGoal?: boolean;
  isVirtual?: boolean;
  originalId?: string;
  parentRecurringId?: string;
  skipDates?: string[];
}

export interface Goal {
  id: string;
  name: string;
  target: number;
  type: string;
  calcMode: 'amount' | 'date';
  contribType: 'fixed' | 'pct';
  autoContrib: number | null;
  autoContribPct: number | null;
  autoContribDate: string | null;
  deadline: string | null;
  color: string;
}

export interface Entity {
  id: string;
  name: string;
}

export interface EmergencyFund {
  useRealBaseExpense: boolean;
  baseExpense: number;
  targetMonths: number;
  contribType: 'fixed' | 'pct';
  autoContrib: number;
  autoContribDate: string;
  autoContribPct: number;
}

export interface Categories {
  income: string[];
  expense: string[];
}

export interface Tip {
  id: string;
  title: string;
  description: string;
  category: string;
  difficulty: 'Fácil' | 'Media' | 'Avanzada';
  targetCategory: string | null;
  savingsPct: number;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  isError?: boolean;
}

export type InvestmentType = 'FCI' | 'Plazo Fijo' | 'Dólar MEP' | 'Dólar CCL' | 'CEDEARs' | 'Cauciones' | 'Acciones' | 'Bonos' | 'Cripto';

export interface Investment {
  id: string;
  type: InvestmentType;
  ticker: string;
  name: string;
  quantity: number;
  purchasePrice: number;
  currentPrice: number;
  currency: 'ARS' | 'USD';
  date: string;
}

export interface AppState {
  user: User | null;
  userProfile: UserProfile;
  transactions: Transaction[];
  goals: Goal[];
  entities: Entity[];
  categories: Categories;
  emergencyFund: EmergencyFund;
  activeTips: string[];
  chatHistory: ChatMessage[];
  investments: Investment[];
  theme: 'light' | 'dark' | 'auto';
  filterDate: string;
  currentEntityId: string | null;
  currentGoalId: string | null;
  globalTxCategoryFilter: string;
}

export interface GenericModalState {
  isOpen: boolean;
  title: string;
  message: string;
  type: 'confirm' | 'prompt';
  initialValue?: string;
  onConfirm?: (val?: string) => void;
}
