import { Transaction } from '../types';

export const formatMoney = (amount: number): string => {
  return new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(amount);
};

export const formatDate = (dateString: string): string => {
  if (!dateString) return '';
  const parts = dateString.split('-');
  if (parts.length === 3) {
    const date = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
    return date.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });
  }
  const d = new Date(dateString);
  const userTimezoneOffset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() + userTimezoneOffset).toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });
};

export const expandTransactions = (txList: Transaction[], startLimit: Date, endLimit: Date): Transaction[] => {
  let expanded: Transaction[] = [];
  
  txList.forEach(tx => {
    if (!tx.isRecurring) {
      const txDate = new Date(tx.date + 'T12:00:00');
      if (txDate >= startLimit && txDate <= endLimit) expanded.push({ ...tx });
      return;
    }
    
    const txDate = new Date(tx.date + 'T12:00:00');
    let endDate = tx.recurrenceEndDate ? new Date(tx.recurrenceEndDate + 'T23:59:59') : new Date('2099-12-31T23:59:59');
    
    if (txDate > endLimit) return; 
    if (endDate < startLimit) return; 
    
    if (tx.recurrenceFrequency === 'monthly') {
      let baseY = txDate.getFullYear();
      let baseM = txDate.getMonth();
      let baseD = txDate.getDate();
      let mOffset = 0;
      while (true) {
        let targetY = baseY + Math.floor((baseM + mOffset) / 12);
        let targetM = (baseM + mOffset) % 12;
        let tempDate = new Date(targetY, targetM, baseD, 12, 0, 0);
        if (tempDate.getMonth() !== targetM) tempDate = new Date(targetY, targetM + 1, 0, 12, 0, 0);
        
        if (tempDate > endDate || tempDate > endLimit) break;
        
        const tempDateStr = tempDate.toISOString().split('T')[0];
        const isSkipped = tx.skipDates && tx.skipDates.includes(tempDateStr);
        
        if (tempDate >= startLimit && !isSkipped) {
          expanded.push({ ...tx, date: tempDateStr, isVirtual: true, originalId: tx.id });
        }
        mOffset++;
      }
    } else if (tx.recurrenceFrequency === 'weekly') {
      let current = new Date(txDate);
      if (current < startLimit) {
        let daysDiff = Math.ceil((startLimit.getTime() - current.getTime()) / (1000 * 60 * 60 * 24));
        let weeksToSkip = Math.floor(daysDiff / 7);
        current.setDate(current.getDate() + weeksToSkip * 7);
        while (current < startLimit) current.setDate(current.getDate() + 7);
      }
      while (current <= endDate && current <= endLimit) {
        const currentStr = current.toISOString().split('T')[0];
        const isSkipped = tx.skipDates && tx.skipDates.includes(currentStr);
        
        if (current >= startLimit && !isSkipped) {
          expanded.push({ ...tx, date: currentStr, isVirtual: true, originalId: tx.id });
        }
        current.setDate(current.getDate() + 7);
      }
    } else if (tx.recurrenceFrequency === 'daily') {
      let current = new Date(txDate);
      if (current < startLimit) current = new Date(startLimit.getFullYear(), startLimit.getMonth(), startLimit.getDate(), 12, 0, 0);
      while (current <= endDate && current <= endLimit) {
        const currentStr = current.toISOString().split('T')[0];
        const isSkipped = tx.skipDates && tx.skipDates.includes(currentStr);
        
        if (current >= startLimit && !isSkipped) {
          expanded.push({ ...tx, date: currentStr, isVirtual: true, originalId: tx.id });
        }
        current.setDate(current.getDate() + 1);
      }
    }
  });
  
  expanded.sort((a, b) => b.date.localeCompare(a.date));
  return expanded;
};

export const expandTransactionsForPeriod = (txList: Transaction[], period: string): Transaction[] => {
  if (period === 'all') {
    let endLimit = new Date();
    endLimit.setHours(23, 59, 59, 999);
    return expandTransactions(txList, new Date('2000-01-01'), endLimit);
  }
  const [year, month] = period.split('-').map(Number);
  const startOfMonth = new Date(year, month - 1, 1);
  const endOfMonth = new Date(year, month, 0, 23, 59, 59);
  return expandTransactions(txList, startOfMonth, endOfMonth);
};

export const calculateCurrentBalance = (txList: Transaction[], filterDate: string): number => {
  let balance = 0;
  let endLimitGlobal;
  if (filterDate === 'all') {
    endLimitGlobal = new Date(); 
    endLimitGlobal.setHours(23, 59, 59, 999);
  } else {
    const [selYear, selMonth] = filterDate.split('-').map(Number);
    endLimitGlobal = new Date(selYear, selMonth, 0, 23, 59, 59); 
  }

  const expandedTxs = expandTransactions(txList, new Date('2000-01-01'), endLimitGlobal);

  expandedTxs.forEach(tx => {
    if (tx.type === 'income' || tx.type === 'debt_taken' || tx.type === 'transfer_out') balance += tx.amount;
    if (tx.type === 'expense' || tx.type === 'debt_given' || tx.type === 'transfer_in') balance -= tx.amount;
  });
  
  return balance;
};

export const calculateGoalBalance = (txList: Transaction[], goalId: string, filterDate: string): number => {
  let endLimitGlobal = filterDate === 'all' ? new Date() : new Date(parseInt(filterDate.split('-')[0]), parseInt(filterDate.split('-')[1]), 0, 23, 59, 59);
  if (filterDate === 'all') endLimitGlobal.setHours(23, 59, 59, 999);
  
  const gTxs = expandTransactions(txList.filter(t => t.goalId === goalId), new Date('2000-01-01'), endLimitGlobal);
  
  let goalBalance = 0;
  gTxs.forEach(tx => {
    if (tx.type === 'transfer_in') goalBalance += tx.amount;
    if (tx.type === 'transfer_out') goalBalance -= tx.amount;
  });
  return goalBalance;
};

export const getMonthlySavingsCapacity = (txList: Transaction[], filterDate: string): number => {
  let period = filterDate === 'all' ? new Date().toISOString().slice(0, 7) : filterDate;
  let income = 0; let expenses = 0;
  const expandedTxs = expandTransactionsForPeriod(txList, period);
  expandedTxs.forEach(tx => {
    if (tx.type === 'income') income += tx.amount;
    if (tx.type === 'expense') expenses += tx.amount;
  });
  return Math.max(0, income - expenses);
};
