
import React, { useContext } from 'react';
import { AppContext } from '../App';
import { TRANSLATIONS } from '../constants';
import { FlaskConical, AlertTriangle, CheckCircle2 } from 'lucide-react';

export const TestLab: React.FC = () => {
  const { state, updateState } = useContext(AppContext);
  const t = TRANSLATIONS[state.settings.language];

  const toggleTestMode = () => {
    updateState({ 
      settings: { 
        ...state.settings, 
        testMode: !state.settings.testMode 
      } 
    });
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div className="flex items-center gap-3 mb-6">
        <FlaskConical className="text-orange-500" size={32} />
        <h1 className="text-3xl font-bold dark:text-white">{t.testLab}</h1>
      </div>

      <div className={`p-8 rounded-xl border-l-8 shadow-sm transition-colors ${
        state.settings.testMode 
          ? 'bg-orange-50 border-orange-500 dark:bg-orange-900/20' 
          : 'bg-white border-slate-300 dark:bg-slate-800 dark:border-slate-600'
      }`}>
        <div className="flex justify-between items-start">
          <div className="space-y-4">
            <h2 className="text-xl font-bold dark:text-white">
              {state.settings.testMode ? "Test Mode Active" : "Test Mode Inactive"}
            </h2>
            <p className="text-slate-600 dark:text-slate-300">
              When Test Mode is active, you can perform all actions in the system (create invoices, delete inventory, etc.), 
              but <strong>no entries will be written to the Audit Log</strong>.
            </p>
            <p className="text-sm text-slate-500 italic">
              Use this mode to train new staff or test functionalities without cluttering your compliance records.
            </p>
          </div>
          
          <button 
            onClick={toggleTestMode}
            className={`px-6 py-3 rounded-lg font-bold shadow-md transition-all transform active:scale-95 ${
              state.settings.testMode 
                ? 'bg-orange-500 text-white hover:bg-orange-600' 
                : 'bg-slate-200 text-slate-700 hover:bg-slate-300 dark:bg-slate-700 dark:text-white'
            }`}
          >
            {state.settings.testMode ? "Disable Test Mode" : "Enable Test Mode"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border dark:border-slate-700">
          <div className="flex items-center gap-2 mb-3 text-green-600">
            <CheckCircle2 size={20} />
            <h3 className="font-bold">What Works</h3>
          </div>
          <ul className="list-disc pl-5 space-y-2 text-sm text-slate-600 dark:text-slate-400">
            <li>Creating Invoices</li>
            <li>Deleting Invoices</li>
            <li>Inventory Updates</li>
            <li>Generating Reports</li>
            <li>Full UI Functionality</li>
          </ul>
        </div>

        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border dark:border-slate-700">
           <div className="flex items-center gap-2 mb-3 text-red-500">
            <AlertTriangle size={20} />
            <h3 className="font-bold">What is Disabled</h3>
          </div>
          <ul className="list-disc pl-5 space-y-2 text-sm text-slate-600 dark:text-slate-400">
            <li><strong>Audit Logging</strong> (Crucial for compliance)</li>
            <li>Permanent external API calls (if configured)</li>
          </ul>
        </div>
      </div>
    </div>
  );
};
