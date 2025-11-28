import React, { useContext } from 'react';
import { AppContext } from '../App';
import { TRANSLATIONS } from '../constants';
import { Download, Upload, FileText } from 'lucide-react';

export const Reports: React.FC = () => {
  const { state, updateState } = useContext(AppContext);
  const t = TRANSLATIONS[state.settings.language];

  // Simulated SIE4 generation
  const generateSIE4 = () => {
    const header = `#FLAGGA 0\n#PROGRAM "NordicLedger" 1.0\n#FORMAT PC8\n#GEN ${new Date().toISOString()}\n#FNAMN "${state.company.name}"`;
    const accounts = state.invoices.map(inv => 
      `#VER A ${inv.id} ${inv.date.replace(/-/g, '')} "Faktura ${inv.id}"\n#TRANS 1510 {${inv.totalGross}}\n#TRANS 3001 {-${inv.totalNet}}\n#TRANS 2611 {-${inv.totalVat}}`
    ).join('\n');
    
    const content = `${header}\n${accounts}`;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `export_${new Date().toISOString().split('T')[0]}.si`;
    a.click();
  };

  const handleBackup = () => {
    const data = JSON.stringify(state);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nordic_ledger_backup.json';
    a.click();
  };

  const handleRestore = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const parsed = JSON.parse(event.target?.result as string);
          updateState(parsed);
          alert('System restored successfully!');
        } catch (e) {
          alert('Invalid backup file');
        }
      };
      reader.readAsText(file);
    }
  };

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold dark:text-white">{t.reports}</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Tax / SIE */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border-l-4 border-yellow-500">
          <h3 className="text-lg font-bold mb-2 dark:text-white">Swedish Tax Export (SIE4)</h3>
          <p className="text-sm text-slate-500 mb-6">Generate a standard SIE4 file for import into Skatteverket or other accounting software.</p>
          <button onClick={generateSIE4} className="flex items-center gap-2 bg-slate-900 dark:bg-slate-700 text-white px-4 py-2 rounded hover:bg-slate-800">
            <FileText size={18} /> {t.sieExport}
          </button>
        </div>

        {/* Backup / Restore */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border-l-4 border-blue-500">
          <h3 className="text-lg font-bold mb-2 dark:text-white">Data Management</h3>
          <p className="text-sm text-slate-500 mb-6">Save a local copy of your data or restore from a previous file.</p>
          
          <div className="flex gap-4">
            <button onClick={handleBackup} className="flex items-center gap-2 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-white px-4 py-2 rounded hover:bg-slate-50 dark:hover:bg-slate-700">
              <Download size={18} /> {t.backup}
            </button>
            <label className="flex items-center gap-2 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-white px-4 py-2 rounded hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer">
              <Upload size={18} /> {t.restore}
              <input type="file" className="hidden" accept=".json" onChange={handleRestore} />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};