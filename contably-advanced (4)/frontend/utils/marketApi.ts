import { InvestmentType } from '../types';
import { api } from '../services/api';

export interface AssetDef {
  ticker: string;
  name: string;
  type: InvestmentType;
  currency: 'ARS' | 'USD';
}

export const ASSETS: AssetDef[] = [
  // CEDEARs
  { ticker: 'AAPL.BA', name: 'Apple', type: 'CEDEARs', currency: 'ARS' },
  { ticker: 'NVDA.BA', name: 'Nvidia', type: 'CEDEARs', currency: 'ARS' },
  { ticker: 'MELI.BA', name: 'Mercado Libre', type: 'CEDEARs', currency: 'ARS' },
  { ticker: 'TSLA.BA', name: 'Tesla', type: 'CEDEARs', currency: 'ARS' },
  { ticker: 'KO.BA', name: 'Coca-Cola', type: 'CEDEARs', currency: 'ARS' },
  { ticker: 'SPY.BA', name: 'S&P 500', type: 'CEDEARs', currency: 'ARS' },
  { ticker: 'MSFT.BA', name: 'Microsoft', type: 'CEDEARs', currency: 'ARS' },
  { ticker: 'GOOGL.BA', name: 'Google', type: 'CEDEARs', currency: 'ARS' },
  { ticker: 'AMZN.BA', name: 'Amazon', type: 'CEDEARs', currency: 'ARS' },
  { ticker: 'META.BA', name: 'Meta', type: 'CEDEARs', currency: 'ARS' },
  { ticker: 'QQQ.BA', name: 'QQQ', type: 'CEDEARs', currency: 'ARS' },
  
  // Acciones Merval
  { ticker: 'YPFD.BA', name: 'YPF', type: 'Acciones', currency: 'ARS' },
  { ticker: 'GGAL.BA', name: 'Galicia', type: 'Acciones', currency: 'ARS' },
  { ticker: 'PAMP.BA', name: 'Pampa Energía', type: 'Acciones', currency: 'ARS' },
  { ticker: 'BMA.BA', name: 'Banco Macro', type: 'Acciones', currency: 'ARS' },
  { ticker: 'ALUA.BA', name: 'Aluar', type: 'Acciones', currency: 'ARS' },
  { ticker: 'TXAR.BA', name: 'Ternium', type: 'Acciones', currency: 'ARS' },
  { ticker: 'CRES.BA', name: 'Cresud', type: 'Acciones', currency: 'ARS' },
  
  // Bonos Argentinos
  { ticker: 'AL30.BA', name: 'Bonar 2030', type: 'Bonos', currency: 'ARS' },
  { ticker: 'GD30.BA', name: 'Global 2030', type: 'Bonos', currency: 'ARS' },
  { ticker: 'BPOREAL.BA', name: 'BPOREAL', type: 'Bonos', currency: 'ARS' },
  
  // Dólar y Cripto
  { ticker: 'MEP', name: 'Dólar MEP', type: 'Dólar MEP', currency: 'ARS' },
  { ticker: 'CCL', name: 'Dólar CCL', type: 'Dólar CCL', currency: 'ARS' },
  { ticker: 'BTC-USD', name: 'Bitcoin', type: 'Cripto', currency: 'USD' },
  { ticker: 'ETH-USD', name: 'Ethereum', type: 'Cripto', currency: 'USD' },
  { ticker: 'USDT-USD', name: 'USDT', type: 'Cripto', currency: 'USD' },
];

// Diccionario de respaldo (Fallback) por si la API falla o no hay conexión
const FALLBACK_PRICES: Record<string, number> = {
  'AAPL.BA': 8500, 'NVDA.BA': 12000, 'MELI.BA': 15000, 'TSLA.BA': 9000,
  'KO.BA': 12000, 'SPY.BA': 25000, 'MSFT.BA': 11000, 'GOOGL.BA': 7500,
  'AMZN.BA': 8000, 'META.BA': 9500, 'QQQ.BA': 22000,
  'YPFD.BA': 22000, 'GGAL.BA': 4500, 'PAMP.BA': 2800, 'BMA.BA': 5600,
  'ALUA.BA': 950, 'TXAR.BA': 850, 'CRES.BA': 1100,
  'AL30.BA': 65000, 'GD30.BA': 70000, 'BPOREAL.BA': 80000,
  'MEP': 1200, 'CCL': 1250,
  'BTC-USD': 65000, 'ETH-USD': 3500, 'USDT-USD': 1
};

export const fetchAssetPrice = async (ticker: string, date?: string): Promise<number> => {
  try {
    // Intentamos consultar la API real del backend
    const data = await api.getMarketPrice(ticker, date);
    return date ? data.purchaseDatePrice : data.currentPrice;
  } catch (error) {
    console.warn(`Error al obtener precio real para ${ticker} desde la API. Usando Fallback local.`, error);
    
    // Fallback logic si el backend no responde (ej. entorno sandbox sin Node.js)
    const basePrice = FALLBACK_PRICES[ticker] || 1000;
    
    if (date && date !== new Date().toISOString().split('T')[0]) {
      // Simular variación histórica basada en la fecha para el entorno de prueba
      const hash = date.split('').reduce((a, b) => { a = ((a << 5) - a) + b.charCodeAt(0); return a & a }, 0);
      const variation = (Math.abs(hash) % 15) / 100; // 0 a 15% de variación
      const sign = hash % 2 === 0 ? 1 : -1;
      return basePrice * (1 + (variation * sign));
    }
    
    return basePrice;
  }
};
