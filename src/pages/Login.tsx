import React, { useState, useContext } from 'react';
import { AppContext } from '../App';
import { TRANSLATIONS } from '../constants';

export const Login: React.FC = () => {
  const { state, login } = useContext(AppContext);
  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');
  const [err, setErr] = useState('');

  const t = TRANSLATIONS[state.settings.language];

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const foundUser = state.users.find(u => u.username === user && u.password === pass);
    if (foundUser) {
      login(foundUser);
    } else {
      setErr('Invalid credentials (try akrem/123)');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 dark:bg-slate-900">
      <div className="bg-white dark:bg-slate-800 p-8 rounded-2xl shadow-xl w-full max-w-md">
        <h2 className="text-3xl font-bold text-center mb-2 dark:text-white">NordicLedger</h2>
        <p className="text-center text-slate-500 mb-8">Professional Accounting System</p>
        
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Username</label>
            <input 
              type="text" 
              value={user} 
              onChange={e => setUser(e.target.value)}
              className="w-full px-4 py-2 rounded-lg border dark:bg-slate-700 dark:border-slate-600 dark:text-white focus:ring-2 focus:ring-accent outline-none"
              placeholder="akrem"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Password</label>
            <input 
              type="password" 
              value={pass} 
              onChange={e => setPass(e.target.value)}
              className="w-full px-4 py-2 rounded-lg border dark:bg-slate-700 dark:border-slate-600 dark:text-white focus:ring-2 focus:ring-accent outline-none"
              placeholder="123"
            />
          </div>
          {err && <p className="text-red-500 text-sm">{err}</p>}
          <button 
            type="submit"
            className="w-full bg-accent hover:bg-blue-600 text-white font-semibold py-3 rounded-lg transition-colors"
          >
            {t.login}
          </button>
        </form>
      </div>
    </div>
  );
};