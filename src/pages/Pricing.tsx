import React, { useContext, useState, useMemo } from 'react';
import { AppContext } from '../App';
import { TRANSLATIONS } from '../constants';
import { Calculator } from 'lucide-react';

export const Pricing: React.FC = () => {
  const { state } = useContext(AppContext);
  const t = TRANSLATIONS[state.settings.language];

  const [selectedMaterialId, setSelectedMaterialId] = useState('');
  const [laborMinutes, setLaborMinutes] = useState(60);
  const [hourlyRate, setHourlyRate] = useState(500);
  const [marginPercent, setMarginPercent] = useState(30);

  const selectedMaterial = state.inventory.find(i => i.id === selectedMaterialId);

  const calculation = useMemo(() => {
    const materialCost = selectedMaterial ? selectedMaterial.costPrice : 0;
    const laborCost = (laborMinutes / 60) * hourlyRate;
    const totalCost = materialCost + laborCost;
    const profit = totalCost * (marginPercent / 100);
    const suggestedPrice = totalCost + profit;
    const vat = suggestedPrice * 0.25;

    return { materialCost, laborCost, totalCost, profit, suggestedPrice, vat };
  }, [selectedMaterial, laborMinutes, hourlyRate, marginPercent]);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-8 rounded-2xl text-white shadow-lg">
        <h1 className="text-3xl font-bold flex items-center gap-3">
            <Calculator /> {t.pricing}
        </h1>
        <p className="opacity-80 mt-2">{t.smartPriceDesc}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm space-y-6">
           <h3 className="font-bold text-lg dark:text-white">Inputs</h3>
           
           <div>
             <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Select Material</label>
             <select 
               className="w-full border p-2 rounded dark:bg-slate-700 dark:text-white"
               value={selectedMaterialId}
               onChange={e => setSelectedMaterialId(e.target.value)}
             >
               <option value="">-- Choose from Inventory --</option>
               {state.inventory.map(i => (
                 <option key={i.id} value={i.id}>{i.name} (Cost: {i.costPrice} SEK)</option>
               ))}
             </select>
           </div>

           <div>
             <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Labor Time (Minutes)</label>
             <input type="number" className="w-full border p-2 rounded dark:bg-slate-700 dark:text-white" value={laborMinutes} onChange={e => setLaborMinutes(Number(e.target.value))} />
           </div>

           <div>
             <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Hourly Rate (SEK)</label>
             <input type="number" className="w-full border p-2 rounded dark:bg-slate-700 dark:text-white" value={hourlyRate} onChange={e => setHourlyRate(Number(e.target.value))} />
           </div>

           <div>
             <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Profit Margin (%)</label>
             <input type="range" min="0" max="100" className="w-full" value={marginPercent} onChange={e => setMarginPercent(Number(e.target.value))} />
             <div className="text-right text-sm text-slate-500">{marginPercent}%</div>
           </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm space-y-4">
          <h3 className="font-bold text-lg dark:text-white">Breakdown</h3>
          
          <div className="space-y-2">
            <div className="flex justify-between p-2 bg-slate-50 dark:bg-slate-700 rounded">
                <span className="text-slate-600 dark:text-slate-300">Material Cost</span>
                <span className="font-mono dark:text-white">{calculation.materialCost.toFixed(2)}</span>
            </div>
            <div className="flex justify-between p-2 bg-slate-50 dark:bg-slate-700 rounded">
                <span className="text-slate-600 dark:text-slate-300">Labor Cost</span>
                <span className="font-mono dark:text-white">{calculation.laborCost.toFixed(2)}</span>
            </div>
             <div className="flex justify-between p-2 bg-slate-100 dark:bg-slate-600 rounded font-medium">
                <span className="text-slate-700 dark:text-slate-200">Total Cost</span>
                <span className="font-mono dark:text-white">{calculation.totalCost.toFixed(2)}</span>
            </div>
             <div className="flex justify-between p-2 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 rounded">
                <span>Profit ({marginPercent}%)</span>
                <span className="font-mono">+{calculation.profit.toFixed(2)}</span>
            </div>
            
            <hr className="border-slate-200 dark:border-slate-700 my-4" />
            
             <div className="flex justify-between items-center">
                <span className="text-lg font-bold dark:text-white">Suggested Price</span>
                <span className="text-2xl font-bold text-blue-600">{calculation.suggestedPrice.toFixed(0)} SEK</span>
            </div>
            <div className="text-right text-sm text-slate-400">
                + VAT (25%): {calculation.vat.toFixed(0)} SEK
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};