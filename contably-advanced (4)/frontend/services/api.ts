import { Transaction, DashboardSummary, User } from '../types';

// ============================================================================
// CLIENTE API REAL
// Utilizamos rutas relativas para que el proxy de Vite las intercepte
// ============================================================================
const API_URL = '/api';

const getHeaders = (): HeadersInit => {
  const session = localStorage.getItem('contably_active_session');
  const headers: Record<string, string> = { 
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  };
  
  if (session) {
    try {
      const user = JSON.parse(session);
      if (user && user.token) {
        headers['Authorization'] = `Bearer ${user.token}`;
      }
    } catch (e) {
      console.error("Error parsing session token");
    }
  }
  return headers;
};

const handleResponse = async (response: Response) => {
  if (!response.ok) {
    const errorBody = await response.text();
    console.error('Error HTTP del servidor:', response.status, errorBody);
    let parsedData;
    try {
      parsedData = JSON.parse(errorBody);
    } catch (e) {
      // No es JSON
    }
    throw new Error(parsedData?.error || parsedData?.message || `Error ${response.status} del backend.`);
  }
  return response.json();
};

export const api = {
  login: async (email: string, password: string): Promise<{ token: string, user: User }> => {
    const res = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    return handleResponse(res);
  },

  register: async (email: string, password: string): Promise<{ token: string, user: User }> => {
    const res = await fetch(`${API_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    return handleResponse(res);
  },

  getDashboardSummary: async (period: string): Promise<DashboardSummary> => {
    const res = await fetch(`${API_URL}/dashboard/summary?period=${period}`, { 
      headers: getHeaders() 
    });
    return handleResponse(res);
  },

  getTransactions: async (): Promise<Transaction[]> => {
    const res = await fetch(`${API_URL}/transactions`, { 
      headers: getHeaders() 
    });
    return handleResponse(res);
  },

  createTransaction: async (data: Partial<Transaction>): Promise<{ id: string, message: string }> => {
    const res = await fetch(`${API_URL}/transactions`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    return handleResponse(res);
  },

  updateTransaction: async (id: string, data: Partial<Transaction>): Promise<{ message: string }> => {
    const res = await fetch(`${API_URL}/transactions/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    return handleResponse(res);
  },

  deleteTransaction: async (id: string): Promise<{ message: string }> => {
    const res = await fetch(`${API_URL}/transactions/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return handleResponse(res);
  },

  getMarketPrice: async (ticker: string, date?: string): Promise<{ symbol: string, purchaseDatePrice: number, currentPrice: number, lastUpdated: string }> => {
    const url = new URL(`${window.location.origin}${API_URL}/market/price`);
    url.searchParams.append('ticker', ticker);
    if (date) url.searchParams.append('date', date);
    
    const res = await fetch(url.toString(), { headers: getHeaders() });
    return handleResponse(res);
  },

  // --------------------------------------------------------
  // CHECKOUT MERCADO PAGO (Checkout Pro)
  // --------------------------------------------------------
  createSubscription: async (email?: string): Promise<{ success: boolean, init_point?: string }> => {
    const res = await fetch(`${API_URL}/subscriptions/create`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ email })
    });
    return handleResponse(res);
  }
};
