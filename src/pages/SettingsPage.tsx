import React, { useContext } from 'react';
import { AppContext } from '../App';
import { TRANSLATIONS } from '../constants';
import { Moon, Sun, Languages } from 'lucide-react';

export const SettingsPage: React.FC = () => {
  const { state, updateState, toggleTheme } = useContext(AppContext);
  const t = TRANSLATIONS[state.settings.language];

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <h1 className="text-2xl font-bold dark:text-white">{t.settings}</h1>
      
      {/* Theme */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-indigo-50 dark:bg-indigo-900 rounded-full text-indigo-600 dark:text-indigo-400">
             {state.settings.theme === 'dark' ? <Moon size={24} /> : <Sun size={24} />}
          </div>
          <div>
            <h3 className="font-bold dark:text-white">Appearance</h3>
            <p className="text-sm text-slate-500">Toggle dark/light mode</p>
          </div>
        </div>
        <button onClick={toggleTheme} className="bg-slate-200 dark:bg-slate-700 px-4 py-2 rounded-lg text-sm font-medium dark:text-white">
          Current: {state.settings.theme.toUpperCase()}
        </button>
      </div>

      {/* Language */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-green-50 dark:bg-green-900 rounded-full text-green-600 dark:text-green-400">
             <Languages size={24} />
          </div>
          <div>
            <h3 className="font-bold dark:text-white">Language</h3>
            <p className="text-sm text-slate-500">System language</p>
          </div>
        </div>
        <select 
          className="bg-slate-100 dark:bg-slate-700 px-4 py-2 rounded-lg border-none outline-none dark:text-white"
          value={state.settings.language}
          onChange={(e) => updateState({ settings: { ...state.settings, language: e.target.value as any }})}
        >
          <option value="en">English</option>
          <option value="sv">Svenska</option>
          <option value="ar">العربية</option>
        </select>
      </div>
    </div>
  );
};