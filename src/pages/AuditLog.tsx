import React, { useContext } from 'react';
import { AppContext } from '../App';
import { TRANSLATIONS } from '../constants';
import { ShieldAlert } from 'lucide-react';

export const AuditLog: React.FC = () => {
  const { state } = useContext(AppContext);
  const t = TRANSLATIONS[state.settings.language];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold dark:text-white flex items-center gap-3">
        <ShieldAlert className="text-red-500" /> {t.audit}
      </h1>

      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 dark:bg-slate-900 border-b dark:border-slate-700">
            <tr>
              <th className="p-4 font-medium text-slate-500">Time</th>
              <th className="p-4 font-medium text-slate-500">User</th>
              <th className="p-4 font-medium text-slate-500">Action</th>
              <th className="p-4 font-medium text-slate-500">Reason</th>
              <th className="p-4 font-medium text-slate-500">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
            {state.auditLog.map(log => (
              <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50">
                <td className="p-4 dark:text-white">{new Date(log.timestamp).toLocaleString()}</td>
                <td className="p-4 dark:text-white">{log.user}</td>
                <td className="p-4">
                  <span className="px-2 py-1 bg-red-100 text-red-700 rounded-full text-xs font-bold">{log.action}</span>
                </td>
                <td className="p-4 dark:text-white italic">"{log.reason}"</td>
                <td className="p-4 text-slate-500 font-mono text-xs">ID: {log.dataSnapshot.id}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {state.auditLog.length === 0 && <div className="p-8 text-center text-slate-500">Log is clean.</div>}
      </div>
    </div>
  );
};