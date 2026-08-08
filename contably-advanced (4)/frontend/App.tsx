import React, { useState } from 'react';
import { AppProvider, useAppContext } from './context/AppContext';
import { Layout } from './components/Layout';
import { Modals } from './components/Modals';
import { Dashboard } from './views/Dashboard';
import { Transactions } from './views/Transactions';
import { Debts } from './views/Debts';
import { EntityDetail } from './views/EntityDetail';
import { Goals } from './views/Goals';
import { GoalDetail } from './views/GoalDetail';
import { EmergencyFund } from './views/EmergencyFund';
import { Savings } from './views/Savings';
import { Categories } from './views/Categories';
import { Onboarding } from './views/Onboarding';
import { Tips } from './views/Tips';
import { Chatbot } from './views/Chatbot';
import { Investments } from './views/Investments';
import { CheckCircle } from 'lucide-react';

const AppContent: React.FC = () => {
  const { userProfile, toast } = useAppContext();
  const [currentTab, setCurrentTab] = useState(userProfile.completedOnboarding ? 'dashboard' : 'onboarding');

  const renderView = () => {
    switch (currentTab) {
      case 'onboarding': return <Onboarding setTab={setCurrentTab} />;
      case 'dashboard': return <Dashboard setTab={setCurrentTab} />;
      case 'transactions': return <Transactions />;
      case 'investments': return <Investments />;
      case 'debts': return <Debts setTab={setCurrentTab} />;
      case 'entity-detail': return <EntityDetail setTab={setCurrentTab} />;
      case 'goals': return <Goals setTab={setCurrentTab} />;
      case 'goal-detail': return <GoalDetail setTab={setCurrentTab} />;
      case 'emergency-fund': return <EmergencyFund setTab={setCurrentTab} />;
      case 'savings': return <Savings />;
      case 'tips': return <Tips />;
      case 'chatbot': return <Chatbot />;
      case 'categories': return <Categories setTab={setCurrentTab} />;
      default: return <Dashboard setTab={setCurrentTab} />;
    }
  };

  return (
    <Layout currentTab={currentTab} setTab={setCurrentTab}>
      {renderView()}
      <Modals />
      
      {/* Toast Notification */}
      <div className={`fixed top-4 left-1/2 transform -translate-x-1/2 bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-6 py-3 rounded-full shadow-lg text-sm font-medium z-[60] flex items-center gap-2 transition-all duration-300 ${toast.visible ? 'opacity-100 translate-y-0' : 'opacity-0 pointer-events-none -translate-y-5'}`}>
        <CheckCircle className="text-brand-400 dark:text-brand-600" size={18} />
        <span>{toast.message}</span>
      </div>
    </Layout>
  );
};

const App: React.FC = () => {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
};

export default App;
