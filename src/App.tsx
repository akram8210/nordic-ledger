
import React, { createContext, useState, useEffect, ReactNode } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { Invoices } from './pages/Invoices';
import { PurchaseOrders } from './pages/PurchaseOrders';
import { Inventory } from './pages/Inventory';
import { Login } from './pages/Login';
import type { AppState, User, Language, Theme, AuditLogEntry } from './types';
import { INITIAL_USERS, INITIAL_COMPANY, MOCK_INVENTORY, TRANSLATIONS } from './constants';
import { SettingsPage } from './pages/SettingsPage';
import { Reports } from './pages/Reports';
import { Pricing } from './pages/Pricing';
import { Company } from './pages/Company';
import { AuditLog } from './pages/AuditLog';
import { TestLab } from './pages/TestLab';

// --- Context ---
interface AppContextType {
  state: AppState;
  login: (u: User) => void;
  logout: () => void;
  updateState: (newState: Partial<AppState>) => void;
  toggleTheme: () => void;
  addAuditLog: (entry: Omit<AuditLogEntry, 'id' | 'timestamp'>) => void;
}

export const AppContext = createContext<AppContextType>({} as AppContextType);

// --- Initial State Helper ---
const loadState = (): AppState => {
  const saved = localStorage.getItem('nordicLedgerState');
  let loadedState: AppState | null = null;
  
  if (saved) {
    try {
      loadedState = JSON.parse(saved);
    } catch (e) {
      console.error("Failed to parse saved state", e);
    }
  }

  // Default state structure
  const defaultState: AppState = {
    users: INITIAL_USERS,
    currentUser: null,
    company: INITIAL_COMPANY,
    inventory: MOCK_INVENTORY,
    invoices: [],
    purchaseOrders: [],
    expenses: [],
    auditLog: [],
    settings: {
      language: 'en',
      theme: 'system',
      warningsEnabled: true,
      testMode: false
    },
    sequenceCounters: {
      invoice: 1,
      purchaseOrder: 1
    }
  };

  if (!loadedState) return defaultState;

  // Migration Logic: Ensure sequenceCounters exist
  if (!loadedState.sequenceCounters) {
    loadedState.sequenceCounters = {
      invoice: (loadedState.invoices?.length || 0) + 1,
      purchaseOrder: (loadedState.purchaseOrders?.length || 0) + 1
    };
  }

  // Migration Logic: Convert legacy numeric IDs to string IDs
  if (loadedState.invoices && loadedState.invoices.some((inv: any) => typeof inv.id === 'number')) {
    loadedState.invoices = loadedState.invoices.map((inv: any) => ({
      ...inv,
      id: typeof inv.id === 'number' ? `INV-${String(inv.id).padStart(5, '0')}` : inv.id
    }));
  }

  if (loadedState.purchaseOrders && loadedState.purchaseOrders.some((po: any) => typeof po.id === 'number')) {
    loadedState.purchaseOrders = loadedState.purchaseOrders.map((po: any) => ({
      ...po,
      id: typeof po.id === 'number' ? `PO-${String(po.id).padStart(5, '0')}` : po.id
    }));
  }

  return { ...defaultState, ...loadedState };
};

// --- Main App Component ---
const App: React.FC = () => {
  const [state, setState] = useState<AppState>(loadState());

  useEffect(() => {
    localStorage.setItem('nordicLedgerState', JSON.stringify(state));
    // Apply theme
    const root = window.document.documentElement;
    if (state.settings.theme === 'dark' || (state.settings.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state]);

  const updateState = (updates: Partial<AppState>) => {
    setState(prev => ({ ...prev, ...updates }));
  };

  const login = (user: User) => updateState({ currentUser: user });
  const logout = () => updateState({ currentUser: null });
  
  const toggleTheme = () => {
    const next = state.settings.theme === 'light' ? 'dark' : 'light';
    setState(prev => ({ ...prev, settings: { ...prev.settings, theme: next }}));
  };

  const addAuditLog = (entry: Omit<AuditLogEntry, 'id' | 'timestamp'>) => {
    // If Test Mode is active, do not record audit logs
    if (state.settings.testMode) return;

    const newEntry: AuditLogEntry = {
      ...entry,
      id: Math.random().toString(36).substr(2, 9),
      timestamp: new Date().toISOString()
    };
    setState(prev => ({ ...prev, auditLog: [newEntry, ...prev.auditLog] }));
  };

  return (
    <AppContext.Provider value={{ state, login, logout, updateState, toggleTheme, addAuditLog }}>
      <HashRouter>
        <Routes>
          <Route path="/" element={!state.currentUser ? <Login /> : <Navigate to="/dashboard" />} />
          <Route element={state.currentUser ? <Layout /> : <Navigate to="/" />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/invoices" element={<Invoices />} />
            <Route path="/purchase-orders" element={<PurchaseOrders />} />
            <Route path="/inventory" element={<Inventory />} />
            <Route path="/pricing" element={<Pricing />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/company" element={<Company />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/audit" element={<AuditLog />} />
            <Route path="/test" element={<TestLab />} />
            {/* Placeholders for other routes */}
            <Route path="/expenses" element={<div className="p-8">Expenses Module (Coming Soon)</div>} />
            <Route path="/users" element={<div className="p-8">User Manager (Coming Soon)</div>} />
          </Route>
        </Routes>
      </HashRouter>
    </AppContext.Provider>
  );
};

export default App;