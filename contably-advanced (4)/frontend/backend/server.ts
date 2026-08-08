import express from 'express';
import cors from 'cors';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import pool from './db';
import { authenticateToken, optionalAuthenticateToken, AuthRequest } from './middleware';
import path from 'path';
import { MercadoPagoConfig, Preference } from 'mercadopago';

const app = express();
app.use(cors());
app.use(express.json());

// Inicialización de Mercado Pago con credenciales de Producción
const client = new MercadoPagoConfig({ 
  accessToken: process.env.MP_ACCESS_TOKEN || 'APP_USR-6132844381724931-080517-a65c9d217f6374e56b956c1333b56b89-1274924946' 
});

// ==========================================
// 1. RUTAS DE LA API (DEBEN IR PRIMERO)
// ==========================================

// 1. ENDPOINT PARA WEBHOOKS E IPN (Responde siempre 200 OK)
app.all('/api/webhooks/mercadopago', (req, res) => {
  console.log('Notificación recibida de Mercado Pago:', req.query, req.body);
  return res.status(200).send('OK');
});

// 2. ENDPOINT PARA CREAR PREFERENCIA DE PAGO (Checkout Pro)
app.post('/api/checkout/create-preference', optionalAuthenticateToken, async (req: AuthRequest, res) => {
  try {
    const origin = req.headers.origin || 'https://genai-app-contablyreactspa-1-1785941319984-788900103164.us-central1.run.app';
    
    let payerEmail = req.body.email || req.user?.email;

    if (!payerEmail || payerEmail === 'agustinscarmato09@gmail.com' || payerEmail.includes('testuser')) {
      payerEmail = 'cliente.demo@gmail.com'; 
    }

    const preference = new Preference(client);
    const response = await preference.create({
      body: {
        items: [
          {
            id: "contably-premium",
            title: "Contably Premium - Suscripción Mensual",
            quantity: 1,
            unit_price: 1500,
            currency_id: "ARS"
          }
        ],
        payer: {
          email: payerEmail
        },
        back_urls: {
          success: `${origin}/?subscription=success`,
          failure: `${origin}/?subscription=failure`,
          pending: `${origin}/?subscription=pending`
        },
        auto_return: "approved"
      }
    });

    console.log('Preferencia creada con éxito. ID:', response.id);

    const checkoutUrl = response.init_point || response.sandbox_init_point || (response as any).body?.init_point;

    if (!checkoutUrl) {
      console.error('Mercado Pago no devolvió init_point:', response);
      return res.status(400).json({ success: false, error: 'Mercado Pago no devolvió init_point.' });
    }

    return res.json({ success: true, init_point: checkoutUrl });
  } catch (error: any) {
    console.error('Error creando preferencia en Mercado Pago:', error);
    return res.status(500).json({ success: false, error: error.message });
  }
});

// AUTH ENDPOINTS
app.post('/api/auth/register', async (req, res) => {
  const { email, password } = req.body;
  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const userId = uuidv4();
    
    await pool.execute(
      'INSERT INTO users (id, email, password_hash) VALUES (?, ?, ?)',
      [userId, email, hashedPassword]
    );
    
    const token = jwt.sign({ id: userId, email }, process.env.JWT_SECRET || 'super_secret_key', { expiresIn: '7d' });
    res.status(201).json({ token, user: { id: userId, email, isPremium: false } });
  } catch (error: any) {
    if (error.code === 'ER_DUP_ENTRY') return res.status(400).json({ error: 'El email ya está registrado.' });
    res.status(500).json({ error: 'Error en el servidor.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const [rows]: any = await pool.execute('SELECT * FROM users WHERE email = ?', [email]);
    const user = rows[0];

    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ error: 'Credenciales inválidas.' });
    }

    const token = jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET || 'super_secret_key', { expiresIn: '7d' });
    res.json({ token, user: { id: user.id, email: user.email, avatarUrl: user.avatar_url, isPremium: user.is_premium || false } });
  } catch (error) {
    res.status(500).json({ error: 'Error en el servidor.' });
  }
});

// ==========================================
// TRANSACTIONS ENDPOINTS (CRUD COMPLETO)
// ==========================================

// OBTENER TODAS LAS TRANSACCIONES
app.get('/api/transactions', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const [rows]: any = await pool.execute(
      `SELECT id, type, amount, description as \`desc\`, category, entity_id as entityId, goal_id as goalId, 
      DATE_FORMAT(date, '%Y-%m-%d') as date, is_recurring as isRecurring, recurrence_frequency as recurrenceFrequency, 
      DATE_FORMAT(recurrence_end_date, '%Y-%m-%d') as recurrenceEndDate, is_auto_ef as isAutoEF, is_auto_goal as isAutoGoal 
      FROM transactions WHERE user_id = ? ORDER BY date DESC`, 
      [req.user!.id]
    );
    
    const formatted = rows.map((r: any) => ({
      ...r,
      amount: parseFloat(r.amount),
      isRecurring: !!r.isRecurring,
      isAutoEF: !!r.isAutoEF,
      isAutoGoal: !!r.isAutoGoal
    }));
    
    res.json(formatted);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener transacciones' });
  }
});

// CREAR TRANSACCIÓN
app.post('/api/transactions', authenticateToken, async (req: AuthRequest, res) => {
  const userId = req.user!.id;
  const { id, type, amount, desc, category, entityId, goalId, date, isRecurring, recurrenceFrequency, recurrenceEndDate, isAutoEF, isAutoGoal } = req.body;

  try {
    const txId = id || uuidv4();
    await pool.execute(
      `INSERT INTO transactions 
      (id, user_id, type, amount, description, category, entity_id, goal_id, date, is_recurring, recurrence_frequency, recurrence_end_date, is_auto_ef, is_auto_goal) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [txId, userId, type, amount, desc, category || null, entityId || null, goalId || null, date, isRecurring || false, recurrenceFrequency || null, recurrenceEndDate || null, isAutoEF || false, isAutoGoal || false]
    );
    res.status(201).json({ message: 'Transacción registrada', id: txId });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al registrar la transacción.' });
  }
});

// ACTUALIZAR TRANSACCIÓN
app.put('/api/transactions/:id', authenticateToken, async (req: AuthRequest, res) => {
  const userId = req.user!.id;
  const txId = req.params.id;
  const { type, amount, desc, category, entityId, goalId, date, isRecurring, recurrenceFrequency, recurrenceEndDate } = req.body;

  try {
    await pool.execute(
      `UPDATE transactions SET 
      type = ?, amount = ?, description = ?, category = ?, entity_id = ?, goal_id = ?, date = ?, is_recurring = ?, recurrence_frequency = ?, recurrence_end_date = ?
      WHERE id = ? AND user_id = ?`,
      [type, amount, desc, category || null, entityId || null, goalId || null, date, isRecurring || false, recurrenceFrequency || null, recurrenceEndDate || null, txId, userId]
    );
    res.json({ message: 'Transacción actualizada' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al actualizar la transacción.' });
  }
});

// ELIMINAR TRANSACCIÓN
app.delete('/api/transactions/:id', authenticateToken, async (req: AuthRequest, res) => {
  const userId = req.user!.id;
  const txId = req.params.id;
  try {
    await pool.execute('DELETE FROM transactions WHERE id = ? AND user_id = ?', [txId, userId]);
    res.json({ message: 'Transacción eliminada' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al eliminar la transacción.' });
  }
});

app.get('/api/dashboard/summary', authenticateToken, async (req: AuthRequest, res) => {
  const userId = req.user!.id;
  const { period } = req.query;

  try {
    let dateFilter = '';
    let queryParams: any[] = [userId];

    if (period && period !== 'all') {
      dateFilter = 'AND DATE_FORMAT(date, "%Y-%m") = ?';
      queryParams.push(period);
    }

    const [txRows]: any = await pool.execute(
      `SELECT type, SUM(amount) as total 
       FROM transactions 
       WHERE user_id = ? ${dateFilter} 
       GROUP BY type`,
      queryParams
    );

    let income = 0;
    let expense = 0;
    let netDebt = 0;

    txRows.forEach((row: any) => {
      if (row.type === 'income') income += parseFloat(row.total);
      if (row.type === 'expense') expense += parseFloat(row.total);
      if (row.type === 'debt_given') netDebt += parseFloat(row.total);
      if (row.type === 'debt_taken') netDebt -= parseFloat(row.total);
    });

    res.json({
      income,
      expense,
      savings: income - expense,
      netDebt
    });
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener el resumen.' });
  }
});

// MARKET API ENDPOINT (Inversiones)
app.get('/api/market/price', async (req, res) => {
  const { ticker, date } = req.query;
  if (!ticker || typeof ticker !== 'string') {
    return res.status(400).json({ error: 'El parámetro ticker es requerido' });
  }

  try {
    let currentPrice = 0;
    let purchaseDatePrice = 0;

    if (ticker === 'MEP' || ticker === 'CCL') {
      const type = ticker === 'MEP' ? 'bolsa' : 'contadoconliqui';
      const currentRes = await fetch(`https://dolarapi.com/v1/dolares/${type}`);
      const currentData = await currentRes.json();
      currentPrice = currentData.venta;

      if (date) {
        const [year, month, day] = (date as string).split('-');
        const histRes = await fetch(`https://api.argentinadatos.com/v1/cotizaciones/dolares/${type}/${year}/${month}/${day}`);
        if (histRes.ok) {
          const histData = await histRes.json();
          purchaseDatePrice = histData.venta || currentPrice;
        } else {
          purchaseDatePrice = currentPrice;
        }
      } else {
        purchaseDatePrice = currentPrice;
      }
    } else {
      const currentRes = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${ticker}?interval=1d&range=1d`);
      const currentData = await currentRes.json();
      
      if (currentData.chart.result && currentData.chart.result.length > 0) {
        const meta = currentData.chart.result[0].meta;
        currentPrice = meta.regularMarketPrice;
      }

      if (date) {
        const targetDate = new Date(date as string);
        const start = Math.floor(targetDate.getTime() / 1000);
        const end = start + 86400 * 4;
        
        const histRes = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${ticker}?interval=1d&period1=${start}&period2=${end}`);
        const histData = await histRes.json();
        
        if (histData.chart.result && histData.chart.result.length > 0 && histData.chart.result[0].indicators.quote[0].close) {
          const closes = histData.chart.result[0].indicators.quote[0].close;
          purchaseDatePrice = closes.find((c: number | null) => c !== null) || currentPrice;
        } else {
          purchaseDatePrice = currentPrice;
        }
      } else {
        purchaseDatePrice = currentPrice;
      }
    }

    res.json({
      symbol: ticker,
      currentPrice,
      purchaseDatePrice,
      lastUpdated: new Date().toISOString()
    });
  } catch (error) {
    console.error('Market API Error:', error);
    res.status(500).json({ error: 'Error al consultar la API de mercado' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Servidor corriendo en puerto ${PORT}`));
