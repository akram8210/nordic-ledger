import React, { useContext, useState } from 'react';
import { AppContext } from '../App';
import { TRANSLATIONS, SWEDISH_BANKS } from '../constants';

export const Company: React.FC = () => {
  const { state, updateState } = useContext(AppContext);
  const t = TRANSLATIONS[state.settings.language];
  const [info, setInfo] = useState(state.company);

  const handleSave = () => {
    updateState({ company: info });
    alert('Company info saved!');
  };

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-6 dark:text-white">{t.company}</h1>
      
      <div className="bg-white dark:bg-slate-800 p-8 rounded-xl shadow-sm space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1 dark:text-slate-300">Company Name</label>
          <input className="w-full border p-2 rounded dark:bg-slate-700 dark:text-white" value={info.name} onChange={e => setInfo({...info, name: e.target.value})} />
        </div>
        <div className="grid grid-cols-2 gap-4">
           <div>
            <label className="block text-sm font-medium mb-1 dark:text-slate-300">Org Number</label>
            <input className="w-full border p-2 rounded dark:bg-slate-700 dark:text-white" value={info.orgNumber} onChange={e => setInfo({...info, orgNumber: e.target.value})} />
           </div>
           <div>
            <label className="block text-sm font-medium mb-1 dark:text-slate-300">VAT Number (Momsnr)</label>
            <input className="w-full border p-2 rounded dark:bg-slate-700 dark:text-white" value={info.vatNumber} onChange={e => setInfo({...info, vatNumber: e.target.value})} />
           </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1 dark:text-slate-300">Bank Account</label>
           <div className="flex gap-2">
             <select className="border p-2 rounded dark:bg-slate-700 dark:text-white w-1/3">
               {SWEDISH_BANKS.map(b => <option key={b}>{b}</option>)}
             </select>
             <input className="w-full border p-2 rounded dark:bg-slate-700 dark:text-white" placeholder="BG/PG Number" value={info.bankAccount} onChange={e => setInfo({...info, bankAccount: e.target.value})} />
           </div>
        </div>

        <button onClick={handleSave} className="w-full bg-accent text-white py-3 rounded-lg font-semibold hover:bg-blue-600 mt-4">
          {t.save} Changes
        </button>
      </div>
    </div>
  );
};