import React, { useContext, useState, useMemo } from 'react';
import { AppContext } from '../App';
import { TRANSLATIONS } from '../constants';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { askAccountant } from '../services/geminiService';
import { Bot, Send, Sparkles } from 'lucide-react';

export const Dashboard: React.FC = () => {
  const { state } = useContext(AppContext);
  const t = TRANSLATIONS[state.settings.language];
  
  // AI State
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiResponse, setAiResponse] = useState('');
  const [isThinking, setIsThinking] = useState(false);

  // Statistics
  const stats = useMemo(() => {
    const totalSales = state.invoices.reduce((acc, inv) => acc + inv.totalGross, 0);
    const totalNet = state.invoices.reduce((acc, inv) => acc + inv.totalNet, 0);
    const totalVat = state.invoices.reduce((acc, inv) => acc + inv.totalVat, 0);
    // Mock expenses calculation
    const totalExpenses = state.expenses.reduce((acc, exp) => acc + exp.amount, 0);
    
    return { totalSales, totalNet, totalVat, profit: totalNet - totalExpenses };
  }, [state.invoices, state.expenses]);

  const chartData = [
    { name: 'Revenue', value: stats.totalNet },
    { name: 'Expenses', value: 12000 }, // Mock data for visual
    { name: 'VAT', value: stats.totalVat },
    { name: 'Profit', value: stats.profit }
  ];

  const handleAskAi = async () => {
    if (!aiPrompt.trim()) return;
    setIsThinking(true);
    setAiResponse('');
    // Use env variable in real app. For demo, we might fail gracefully if missing.
    const apiKey = process.env.API_KEY || ''; 
    const response = await askAccountant(aiPrompt, state, apiKey);
    setAiResponse(response);
    setIsThinking(false);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatCard title={t.totalSales} value={`${stats.totalSales.toLocaleString()} SEK`} color="bg-blue-500" />
        <StatCard title={t.netProfit} value={`${stats.profit.toLocaleString()} SEK`} color="bg-green-500" />
        <StatCard title={t.vat} value={`${stats.totalVat.toLocaleString()} SEK`} color="bg-purple-500" />
        <StatCard title="Expenses" value="12,000 SEK" color="bg-red-500" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Financial Overview Chart */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm">
          <h3 className="text-lg font-semibold mb-4 dark:text-white">Financial Overview</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="name" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px', color: '#fff' }}
                />
                <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* AI Accountant */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm flex flex-col">
          <div className="flex items-center gap-2 mb-4">
            <div className="p-2 bg-indigo-100 dark:bg-indigo-900 rounded-lg">
              <Sparkles className="text-indigo-600 dark:text-indigo-400" size={20} />
            </div>
            <h3 className="text-lg font-semibold dark:text-white">{t.askAI}</h3>
          </div>
          
          <div className="flex-1 bg-slate-50 dark:bg-slate-900 rounded-lg p-4 mb-4 overflow-y-auto max-h-60 min-h-[200px]">
            {aiResponse ? (
               <div className="prose dark:prose-invert text-sm">
                 <p>{aiResponse}</p>
               </div>
            ) : (
              <div className="text-slate-400 text-center mt-10 text-sm">
                Ask me about your finances, Swedish tax laws, or analyze your data.
              </div>
            )}
            {isThinking && <div className="text-indigo-500 text-sm mt-2 animate-pulse">Thinking...</div>}
          </div>

          <div className="relative">
            <input 
              type="text" 
              className="w-full pl-4 pr-12 py-3 rounded-lg border dark:bg-slate-700 dark:border-slate-600 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none"
              placeholder="How is my profit margin?"
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAskAi()}
            />
            <button 
              onClick={handleAskAi}
              className="absolute right-2 top-2 p-1.5 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition-colors"
            >
              <Send size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ title, value, color }: { title: string, value: string, color: string }) => (
  <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border-l-4 border-l-transparent hover:border-l-current transition-all overflow-hidden relative group">
    <div className={`absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity ${color.replace('bg-', 'text-')}`}>
      <div className={`w-16 h-16 rounded-full ${color}`} />
    </div>
    <p className="text-sm text-slate-500 font-medium uppercase tracking-wider">{title}</p>
    <h4 className="text-2xl font-bold mt-2 dark:text-white">{value}</h4>
  </div>
);