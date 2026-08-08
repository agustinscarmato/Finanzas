import React, { useState, useRef, useEffect } from 'react';
import { useAppContext } from '../context/AppContext';
import { Bot, Send, User, Loader2, Trash2, AlertCircle, RefreshCw } from 'lucide-react';
import { GoogleGenAI, Type, FunctionDeclaration } from '@google/genai';

export const Chatbot: React.FC = () => {
  const { 
    chatHistory, addChatMessage, clearChatHistory, 
    addTransaction, deleteTransaction,
    addGoal, deleteGoal,
    addEntity, deleteEntity,
    addCategory, deleteCategory,
    toggleTip,
    setTheme, theme,
    entities, goals, categories
  } = useAppContext();
  
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chatHistory, loading]);

  // --- DEFINICIÓN DE FUNCIONES PARA EL AGENTE IA ---

  const createTransactionFunc: FunctionDeclaration = {
    name: 'create_transaction',
    description: 'Registra un nuevo movimiento financiero (ingreso, gasto, deuda o transferencia).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        type: { type: Type.STRING, description: 'Tipo: "income", "expense", "debt_given", "debt_taken", "transfer_in", "transfer_out"' },
        amount: { type: Type.NUMBER, description: 'Monto del movimiento' },
        desc: { type: Type.STRING, description: 'Descripción corta' },
        category: { type: Type.STRING, description: 'Categoría (ej. "Alimentación", "Sueldo")' },
        entityId: { type: Type.STRING, description: 'ID del socio/entidad (solo para deudas)' },
        goalId: { type: Type.STRING, description: 'ID de la meta (solo para transferencias)' }
      },
      required: ['type', 'amount', 'desc']
    }
  };

  const deleteTransactionFunc: FunctionDeclaration = {
    name: 'delete_transaction',
    description: 'Elimina un movimiento financiero existente por su ID.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        id: { type: Type.STRING, description: 'ID de la transacción a eliminar' }
      },
      required: ['id']
    }
  };

  const createGoalFunc: FunctionDeclaration = {
    name: 'create_goal',
    description: 'Crea una nueva meta de ahorro.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        name: { type: Type.STRING, description: 'Nombre de la meta' },
        target: { type: Type.NUMBER, description: 'Monto objetivo a alcanzar' },
        type: { type: Type.STRING, description: 'Tipo de meta (ej. "Viaje", "Vehículo", "General")' }
      },
      required: ['name', 'target']
    }
  };

  const deleteGoalFunc: FunctionDeclaration = {
    name: 'delete_goal',
    description: 'Elimina una meta de ahorro existente por su ID.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        id: { type: Type.STRING, description: 'ID de la meta a eliminar' }
      },
      required: ['id']
    }
  };

  const createEntityFunc: FunctionDeclaration = {
    name: 'create_entity',
    description: 'Crea un nuevo socio o entidad para gestionar deudas.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        name: { type: Type.STRING, description: 'Nombre del socio o entidad' }
      },
      required: ['name']
    }
  };

  const deleteEntityFunc: FunctionDeclaration = {
    name: 'delete_entity',
    description: 'Elimina un socio o entidad existente por su ID.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        id: { type: Type.STRING, description: 'ID del socio a eliminar' }
      },
      required: ['id']
    }
  };

  const createCategoryFunc: FunctionDeclaration = {
    name: 'create_category',
    description: 'Crea una nueva categoría para clasificar movimientos.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        type: { type: Type.STRING, description: 'Tipo de categoría: "income" o "expense"' },
        name: { type: Type.STRING, description: 'Nombre de la categoría' }
      },
      required: ['type', 'name']
    }
  };

  const deleteCategoryFunc: FunctionDeclaration = {
    name: 'delete_category',
    description: 'Elimina una categoría existente.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        type: { type: Type.STRING, description: 'Tipo de categoría: "income" o "expense"' },
        name: { type: Type.STRING, description: 'Nombre de la categoría a eliminar' }
      },
      required: ['type', 'name']
    }
  };

  const toggleTipFunc: FunctionDeclaration = {
    name: 'toggle_tip',
    description: 'Activa o desactiva un tip de ahorro en la biblioteca.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        id: { type: Type.STRING, description: 'ID del tip (ej. "t1", "t2")' }
      },
      required: ['id']
    }
  };

  const changeThemeFunc: FunctionDeclaration = {
    name: 'change_theme',
    description: 'Cambia el tema visual de la aplicación.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        theme: { type: Type.STRING, description: 'Tema deseado: "light", "dark" o "auto"' }
      },
      required: ['theme']
    }
  };

  const handleSend = async (text: string) => {
    if (!text.trim()) return;
    
    const userMsgId = Date.now().toString() + Math.random().toString(36).substring(7);
    const userMsg = { id: userMsgId, sender: 'user' as const, text, timestamp: new Date().toISOString() };
    addChatMessage(userMsg);
    setInput('');
    setLoading(true);

    try {
      const apiKey = process.env.API_KEY;
      if (!apiKey) {
        throw new Error("API Key no configurada. Por favor, verifica las variables de entorno.");
      }

      const ai = new GoogleGenAI({ apiKey: apiKey, vertexai: true });

      // Build history for Gemini, excluding error messages
      const contents = chatHistory
        .filter(msg => !msg.isError)
        .map(msg => ({
          role: msg.sender === 'user' ? 'user' : 'model',
          parts: [{ text: msg.text }]
        }));
      contents.push({ role: 'user', parts: [{ text }] });

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: contents,
        config: {
          systemInstruction: `Eres Contably IA, un asistente financiero experto en Argentina. Eres amable, conciso y ayudas al usuario a gestionar sus finanzas. 
          Puedes realizar las siguientes acciones si el usuario te lo pide:
          - Registrar o eliminar movimientos (ingresos, gastos, deudas).
          - Crear o eliminar metas de ahorro.
          - Crear o eliminar socios/entidades.
          - Crear o eliminar categorías.
          - Activar/desactivar tips de ahorro.
          - Cambiar el tema visual (claro/oscuro).
          Si te piden modificar algo, diles que por ahora solo puedes crear o eliminar, y que pueden editar desde la interfaz.
          
          DATOS DEL USUARIO PARA ASOCIAR:
          Socios disponibles: ${entities.map(e => `{id: '${e.id}', name: '${e.name}'}`).join(', ')}
          Metas disponibles: ${goals.map(g => `{id: '${g.id}', name: '${g.name}'}`).join(', ')}
          Categorías de ingreso: ${categories.income.join(', ')}
          Categorías de gasto: ${categories.expense.join(', ')}
          
          IMPORTANTE: Cuando registres una deuda, DEBES incluir el entityId del socio correspondiente. Cuando registres una transferencia a meta, DEBES incluir el goalId.`,
          tools: [{ 
            functionDeclarations: [
              createTransactionFunc, deleteTransactionFunc,
              createGoalFunc, deleteGoalFunc,
              createEntityFunc, deleteEntityFunc,
              createCategoryFunc, deleteCategoryFunc,
              toggleTipFunc, changeThemeFunc
            ] 
          }]
        }
      });

      let responseText = response.text || '';

      // Handle Function Calls (Tool Calling)
      if (response.functionCalls && response.functionCalls.length > 0) {
        for (const call of response.functionCalls) {
          const args = call.args as any;
          
          switch (call.name) {
            case 'create_transaction':
              addTransaction({
                id: Date.now().toString(),
                type: args.type,
                amount: args.amount,
                desc: args.desc,
                category: args.category || null,
                entityId: args.entityId || null,
                goalId: args.goalId || null,
                date: new Date().toISOString().split('T')[0],
                isRecurring: false,
                recurrenceFrequency: null,
                recurrenceEndDate: null
              });
              responseText += `\n\n✅ He registrado el movimiento de $${args.amount} en "${args.desc}".`;
              break;
            case 'delete_transaction':
              deleteTransaction(args.id);
              responseText += `\n\n✅ He eliminado el movimiento solicitado.`;
              break;
            case 'create_goal':
              addGoal({
                id: Date.now().toString(),
                name: args.name,
                target: args.target,
                type: args.type || 'General',
                calcMode: 'amount',
                contribType: 'fixed',
                autoContrib: null,
                autoContribPct: null,
                autoContribDate: null,
                deadline: null,
                color: 'bg-brand-500'
              });
              responseText += `\n\n✅ He creado la meta "${args.name}" por $${args.target}.`;
              break;
            case 'delete_goal':
              deleteGoal(args.id);
              responseText += `\n\n✅ He eliminado la meta solicitada.`;
              break;
            case 'create_entity':
              addEntity({ id: Date.now().toString(), name: args.name });
              responseText += `\n\n✅ He agregado a "${args.name}" como nuevo socio.`;
              break;
            case 'delete_entity':
              deleteEntity(args.id);
              responseText += `\n\n✅ He eliminado al socio solicitado.`;
              break;
            case 'create_category':
              addCategory(args.type, args.name);
              responseText += `\n\n✅ He creado la categoría "${args.name}".`;
              break;
            case 'delete_category':
              deleteCategory(args.type, args.name);
              responseText += `\n\n✅ He eliminado la categoría "${args.name}".`;
              break;
            case 'toggle_tip':
              toggleTip(args.id);
              responseText += `\n\n✅ He actualizado el estado del tip.`;
              break;
            case 'change_theme':
              setTheme(args.theme);
              responseText += `\n\n✅ He cambiado el tema visual a ${args.theme}.`;
              break;
          }
        }
      }

      if (!responseText) responseText = "He realizado la acción solicitada.";

      addChatMessage({
        id: Date.now().toString() + Math.random().toString(36).substring(7),
        sender: 'assistant',
        text: responseText,
        timestamp: new Date().toISOString()
      });

    } catch (error: any) {
      console.error("Error calling Gemini API:", error);
      addChatMessage({
        id: Date.now().toString() + Math.random().toString(36).substring(7),
        sender: 'assistant',
        text: error.message || 'Lo siento, hubo un error al procesar tu solicitud. Verifica tu conexión o la configuración de la API.',
        timestamp: new Date().toISOString(),
        isError: true
      });
    } finally {
      setLoading(false);
    }
  };

  const quickActions = [
    "Registrá un gasto de $5000 en Café",
    "Creá una meta para mis Vacaciones de $500000",
    "Agregá a Juan como socio",
    "Cambiá el tema a oscuro"
  ];

  return (
    <div className="animate-fade-in flex flex-col h-[calc(100vh-120px)] md:h-[calc(100vh-80px)]">
      <div className="flex justify-between items-center mb-4 flex-shrink-0">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Bot className="text-brand-500" /> Contably IA
          </h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm">Tu asistente financiero personal.</p>
        </div>
        <button onClick={clearChatHistory} className="text-slate-400 hover:text-rose-500 transition-colors p-2" title="Limpiar chat">
          <Trash2 size={20} />
        </button>
      </div>

      <div className="glass-card rounded-3xl flex-1 flex flex-col overflow-hidden border border-slate-200 dark:border-slate-800">
        <div className="flex-1 overflow-y-auto p-6 space-y-6 no-scrollbar">
          {chatHistory.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center opacity-70">
              <Bot size={48} className="text-brand-500 mb-4" />
              <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-2">¡Hola! Soy Contably IA</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mb-8">
                Puedo ayudarte a resolver dudas financieras, registrar gastos, crear metas, gestionar socios y mucho más. ¿En qué te ayudo hoy?
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {quickActions.map((action, idx) => (
                  <button 
                    key={idx}
                    onClick={() => handleSend(action)}
                    className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-4 py-2 rounded-full text-xs font-bold hover:bg-brand-50 hover:text-brand-600 dark:hover:bg-brand-900/30 dark:hover:text-brand-400 transition-colors"
                  >
                    {action}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            chatHistory.map(msg => (
              <div key={msg.id} className={`flex gap-4 ${msg.sender === 'user' ? 'flex-row-reverse' : ''}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${msg.sender === 'user' ? 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300' : msg.isError ? 'bg-rose-500 text-white' : 'bg-brand-500 text-white'}`}>
                  {msg.sender === 'user' ? <User size={16} /> : msg.isError ? <AlertCircle size={16} /> : <Bot size={16} />}
                </div>
                <div className={`max-w-[80%] rounded-2xl p-4 text-sm ${msg.sender === 'user' ? 'bg-brand-500 text-white rounded-tr-none' : msg.isError ? 'bg-rose-50 dark:bg-rose-900/20 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-800 rounded-tl-none' : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-tl-none'}`}>
                  <p className="whitespace-pre-wrap">{msg.text}</p>
                  {msg.isError && (
                    <button onClick={() => {
                      // Find the last user message to retry
                      const lastUserMsg = [...chatHistory].reverse().find(m => m.sender === 'user');
                      if (lastUserMsg) handleSend(lastUserMsg.text);
                    }} className="mt-3 flex items-center gap-1 text-xs font-bold text-rose-600 dark:text-rose-400 hover:underline">
                      <RefreshCw size={12} /> Reintentar
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
          {loading && (
            <div className="flex gap-4">
              <div className="w-8 h-8 rounded-full bg-brand-500 text-white flex items-center justify-center flex-shrink-0">
                <Bot size={16} />
              </div>
              <div className="bg-slate-100 dark:bg-slate-800 rounded-2xl rounded-tl-none p-4 flex items-center gap-2">
                <Loader2 size={16} className="animate-spin text-brand-500" />
                <span className="text-sm text-slate-500 dark:text-slate-400">Pensando...</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
          <form onSubmit={(e) => { e.preventDefault(); handleSend(input); }} className="flex gap-2">
            <input 
              type="text" 
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Escribe tu mensaje..." 
              className="flex-1 bg-slate-50 dark:bg-slate-800 border-0 rounded-xl px-4 py-3 text-sm outline-none dark:text-white focus:ring-2 focus:ring-brand-500"
              disabled={loading}
            />
            <button 
              type="submit" 
              disabled={!input.trim() || loading}
              className="bg-brand-500 hover:bg-brand-600 text-white p-3 rounded-xl transition-colors disabled:opacity-50 flex items-center justify-center"
            >
              <Send size={20} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
