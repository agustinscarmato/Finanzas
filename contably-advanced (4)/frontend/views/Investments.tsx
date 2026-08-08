import React, { useState, useEffect, useMemo } from 'react';
import { useAppContext } from '../context/AppContext';
import { formatMoney, formatDate } from '../utils/finance';
import { Plus, TrendingUp, TrendingDown, Edit2, Loader2, RefreshCw } from 'lucide-react';
import { fetchAssetPrice } from '../utils/marketApi';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Filler,
  Legend,
} from 'chart.js';
import { Line } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Filler,
  Legend
);

export const Investments: React.FC = () => {
  const { investments, openModal, theme } = useAppContext();
  const [livePrices, setLivePrices] = useState<Record<string, number>>({});
  const [loadingPrices, setLoadingPrices] = useState(false);
  const [timeRange, setTimeRange] = useState<'1M' | '6M' | '1A' | 'MAX'>('1M');
  const [assetFilter, setAssetFilter] = useState<string>('all');

  // Mock USD Rate for simulation
  const USD_RATE = 1200;

  const loadLivePrices = async () => {
    if (investments.length === 0) return;
    setLoadingPrices(true);
    const uniqueTickers = Array.from(new Set(investments.map(i => i.ticker)));
    const prices: Record<string, number> = {};
    
    await Promise.all(uniqueTickers.map(async (ticker) => {
      prices[ticker] = await fetchAssetPrice(ticker);
    }));

    setLivePrices(prices);
    setLoadingPrices(false);
  };

  useEffect(() => {
    let isMounted = true;
    const initLoad = async () => {
      if (investments.length === 0) return;
      setLoadingPrices(true);
      const uniqueTickers = Array.from(new Set(investments.map(i => i.ticker)));
      const prices: Record<string, number> = {};
      
      await Promise.all(uniqueTickers.map(async (ticker) => {
        prices[ticker] = await fetchAssetPrice(ticker);
      }));

      if (isMounted) {
        setLivePrices(prices);
        setLoadingPrices(false);
      }
    };
    initLoad();
    return () => { isMounted = false; };
  }, [investments]);

  // Filter investments for metrics
  const filteredInvestments = useMemo(() => {
    if (assetFilter === 'all') return investments;
    if (['CEDEARs', 'Acciones', 'Cripto', 'Dólar MEP', 'Plazo Fijo', 'FCI', 'Cauciones'].includes(assetFilter)) {
      return investments.filter(i => i.type === assetFilter);
    }
    return investments.filter(i => i.ticker === assetFilter);
  }, [investments, assetFilter]);

  let totalArs = 0;
  let totalUsd = 0;
  let totalPurchaseArs = 0;

  const typeDistribution: Record<string, number> = {};

  filteredInvestments.forEach(inv => {
    const currentP = livePrices[inv.ticker] || inv.currentPrice;
    const currentVal = inv.quantity * currentP;
    const purchaseVal = inv.quantity * inv.purchasePrice;
    
    const valInArs = inv.currency === 'USD' ? currentVal * USD_RATE : currentVal;
    const purchaseInArs = inv.currency === 'USD' ? purchaseVal * USD_RATE : purchaseVal;

    totalArs += valInArs;
    if (inv.currency === 'USD') totalUsd += currentVal;
    totalPurchaseArs += purchaseInArs;

    typeDistribution[inv.type] = (typeDistribution[inv.type] || 0) + valInArs;
  });

  const pnl = totalArs - totalPurchaseArs;
  const pnlPct = totalPurchaseArs > 0 ? (pnl / totalPurchaseArs) * 100 : 0;

  // Colors for pie chart
  const typeColors: Record<string, string> = {
    'FCI': '#3b82f6',
    'Plazo Fijo': '#10b981',
    'Dólar MEP': '#f59e0b',
    'CEDEARs': '#8b5cf6',
    'Cauciones': '#06b6d4',
    'Acciones': '#ec4899',
    'Cripto': '#f43f5e'
  };

  // Chart Data Generation (Mocked historical data based on current value)
  const chartData = useMemo(() => {
    const labels = [];
    const data = [];
    const now = new Date();
    let days = 30;
    if (timeRange === '6M') days = 180;
    if (timeRange === '1A') days = 365;
    if (timeRange === 'MAX') days = 730;

    // Generate a smooth curve ending at current totalArs
    let startVal = totalPurchaseArs > 0 ? totalPurchaseArs : (totalArs * 0.8);
    if (startVal === 0) startVal = 10000; // fallback if empty

    for (let i = days; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      labels.push(d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' }));
      
      // Simple interpolation with some noise
      const progress = 1 - (i / days);
      const interpolated = startVal + (totalArs - startVal) * progress;
      const noise = interpolated * (Math.sin(i) * 0.02); // 2% noise
      data.push(interpolated + noise);
    }
    
    // Ensure the last point is exactly the current total
    data[data.length - 1] = totalArs;

    const isDark = theme === 'dark' || (theme === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    const gridColor = isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)';
    const textColor = isDark ? '#94a3b8' : '#64748b';

    return {
      data: {
        labels,
        datasets: [
          {
            fill: true,
            label: 'Valor del Portafolio',
            data,
            borderColor: '#3b82f6',
            backgroundColor: 'rgba(59, 130, 246, 0.1)',
            tension: 0.4,
            pointRadius: 0,
            pointHoverRadius: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            mode: 'index' as const,
            intersect: false,
            callbacks: {
              label: function(context: any) {
                let label = context.dataset.label || '';
                if (label) {
                  label += ': ';
                }
                if (context.parsed.y !== null) {
                  label += new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' }).format(context.parsed.y);
                }
                return label;
              }
            }
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: textColor, maxTicksLimit: 6 }
          },
          y: {
            grid: { color: gridColor },
            ticks: { 
              color: textColor,
              callback: function(value: any) {
                return '$' + (value / 1000).toFixed(0) + 'k';
              }
            }
          }
        },
        interaction: {
          mode: 'nearest' as const,
          axis: 'x' as const,
          intersect: false
        }
      }
    };
  }, [totalArs, totalPurchaseArs, timeRange, theme]);

  return (
    <div className="animate-fade-in">
      <div className="flex justify-between items-center mb-6">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Tracker de Inversiones</h2>
            {loadingPrices && <Loader2 size={16} className="animate-spin text-brand-500" />}
          </div>
          <p className="text-slate-500 dark:text-slate-400 text-sm">Simula y monitorea tu portafolio en tiempo real.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={loadLivePrices} disabled={loadingPrices} className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 p-2 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors disabled:opacity-50">
            <RefreshCw size={18} className={loadingPrices ? 'animate-spin' : ''} />
          </button>
          <button onClick={() => openModal('investment')} className="bg-brand-600 hover:bg-brand-700 text-white px-4 py-2 rounded-xl text-sm font-bold transition-colors shadow-sm flex items-center gap-2">
            <Plus size={18} /> Registrar Inversión
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6 mb-6">
        <div className="lg:col-span-2 grid sm:grid-cols-2 gap-4">
          <div className="glass-card rounded-3xl p-6 border-t-4 border-brand-500">
            <p className="text-xs font-bold text-slate-500 uppercase mb-1">Valor Total Actual (ARS)</p>
            <h3 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">{formatMoney(totalArs)}</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">Equivalente a U$S {(totalArs / USD_RATE).toFixed(2)}</p>
          </div>
          <div className="glass-card rounded-3xl p-6 border-t-4 border-emerald-500">
            <p className="text-xs font-bold text-slate-500 uppercase mb-1">Rendimiento Acumulado</p>
            <div className="flex items-center gap-2 mb-2">
              <h3 className={`text-3xl font-bold ${pnl >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                {pnl >= 0 ? '+' : ''}{formatMoney(pnl)}
              </h3>
            </div>
            <p className={`text-sm font-bold flex items-center gap-1 ${pnl >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
              {pnl >= 0 ? <TrendingUp size={16}/> : <TrendingDown size={16}/>} {pnlPct.toFixed(2)}% histórico
            </p>
          </div>
        </div>

        <div className="glass-card rounded-3xl p-6 flex flex-col justify-center">
          <p className="text-xs font-bold text-slate-500 uppercase mb-4">Filtros de Vista</p>
          <select value={assetFilter} onChange={e => setAssetFilter(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3 outline-none text-sm font-medium dark:text-white mb-4">
            <option value="all">Todo el Portafolio</option>
            <optgroup label="Por Tipo">
              <option value="CEDEARs">Solo CEDEARs</option>
              <option value="Acciones">Solo Acciones</option>
              <option value="Cripto">Solo Cripto</option>
              <option value="Dólar MEP">Solo Dólar MEP</option>
            </optgroup>
            <optgroup label="Por Activo">
              {Array.from(new Set(investments.map(i => i.ticker))).map(t => (
                <option key={t} value={t}>{t}</option>
              ))}
            </optgroup>
          </select>
          
          <div className="flex gap-2 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
            {(['1M', '6M', '1A', 'MAX'] as const).map(tr => (
              <button 
                key={tr} 
                onClick={() => setTimeRange(tr)}
                className={`flex-1 text-xs font-bold py-1.5 rounded-md transition-all ${timeRange === tr ? 'bg-white dark:bg-slate-700 shadow-sm text-brand-700 dark:text-white' : 'text-slate-500 dark:text-slate-400'}`}
              >
                {tr}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="glass-card rounded-3xl p-6 mb-8 h-80">
        <Line data={chartData.data} options={chartData.options} />
      </div>

      <div className="glass-card rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-xs uppercase tracking-wider">
                <th className="p-4 font-semibold">Activo</th>
                <th className="p-4 font-semibold">Cantidad</th>
                <th className="p-4 font-semibold">Precio Compra</th>
                <th className="p-4 font-semibold">Precio Actual</th>
                <th className="p-4 font-semibold text-right">P&L</th>
                <th className="p-4 w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {filteredInvestments.map(inv => {
                const isUsd = inv.currency === 'USD';
                const prefix = isUsd ? 'U$S ' : '$';
                const currentP = livePrices[inv.ticker] || inv.currentPrice;
                const pnlVal = (currentP - inv.purchasePrice) * inv.quantity;
                const pnlPct = inv.purchasePrice > 0 ? ((currentP - inv.purchasePrice) / inv.purchasePrice) * 100 : 0;
                const pnlColor = pnlVal >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400';

                return (
                  <tr key={inv.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors group">
                    <td className="p-4">
                      <p className="font-bold text-slate-800 dark:text-white">{inv.name}</p>
                      <p className="text-xs text-slate-500">{inv.type} &bull; {formatDate(inv.date)}</p>
                    </td>
                    <td className="p-4 font-medium text-slate-700 dark:text-slate-300">{inv.quantity}</td>
                    <td className="p-4 text-slate-600 dark:text-slate-400">{prefix}{inv.purchasePrice.toLocaleString('es-AR')}</td>
                    <td className="p-4 font-bold text-slate-800 dark:text-white">
                      {prefix}{currentP.toLocaleString('es-AR')}
                      {loadingPrices && <span className="ml-2 inline-block w-2 h-2 bg-brand-500 rounded-full animate-pulse"></span>}
                    </td>
                    <td className={`p-4 text-right font-bold ${pnlColor}`}>
                      {pnlVal >= 0 ? '+' : ''}{prefix}{pnlVal.toLocaleString('es-AR')}
                      <span className="block text-[10px] opacity-80">{pnlPct >= 0 ? '+' : ''}{pnlPct.toFixed(2)}%</span>
                    </td>
                    <td className="p-4 text-right opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => openModal('investment', inv)} className="text-slate-400 hover:text-brand-600 transition-colors"><Edit2 size={16}/></button>
                    </td>
                  </tr>
                );
              })}
              {filteredInvestments.length === 0 && <tr><td colSpan={6} className="p-8 text-center text-slate-500">No tienes inversiones registradas para este filtro.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
