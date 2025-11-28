
import React, { useContext } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, FileText, ShoppingCart, CreditCard, Package, 
  Calculator, FileLock2, FileBarChart, Users, Building, Settings, LogOut, Menu, FlaskConical
} from 'lucide-react';
import { AppContext } from '../App';
import { TRANSLATIONS } from '../constants';

const SidebarItem = ({ to, icon: Icon, label, onClick }: any) => (
  <NavLink 
    to={to} 
    onClick={onClick}
    className={({ isActive }) => 
      `flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors rounded-lg mb-1
      ${isActive 
        ? 'bg-accent text-white shadow-lg shadow-accent/30' 
        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
      }`
    }
  >
    <Icon size={18} />
    <span>{label}</span>
  </NavLink>
);

export const Layout: React.FC = () => {
  const { state, logout, toggleTheme } = useContext(AppContext);
  const navigate = useNavigate();
  const t = TRANSLATIONS[state.settings.language];
  const isRtl = state.settings.language === 'ar';
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className={`flex h-screen bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 ${isRtl ? 'flex-row-reverse' : 'flex-row'}`} dir={isRtl ? 'rtl' : 'ltr'}>
      {/* Sidebar */}
      <aside className={`
        fixed inset-y-0 z-50 w-64 bg-white dark:bg-slate-950 border-r dark:border-slate-800 transform transition-transform duration-200 ease-in-out
        ${mobileOpen ? 'translate-x-0' : '-translate-x-full'} md:relative md:translate-x-0
        flex flex-col
      `}>
        <div className="p-6 border-b dark:border-slate-800">
          <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-cyan-500 bg-clip-text text-transparent">
            NordicLedger
          </h1>
          <p className="text-xs text-slate-500 mt-1">Svensk Bokföring</p>
        </div>

        <nav className="flex-1 overflow-y-auto p-4">
          <SidebarItem to="/dashboard" icon={LayoutDashboard} label={t.dashboard} onClick={() => setMobileOpen(false)} />
          <SidebarItem to="/invoices" icon={FileText} label={t.invoices} onClick={() => setMobileOpen(false)} />
          <SidebarItem to="/purchase-orders" icon={ShoppingCart} label={t.purchaseOrders} onClick={() => setMobileOpen(false)} />
          <SidebarItem to="/expenses" icon={CreditCard} label={t.expenses} onClick={() => setMobileOpen(false)} />
          <SidebarItem to="/inventory" icon={Package} label={t.inventory} onClick={() => setMobileOpen(false)} />
          <SidebarItem to="/pricing" icon={Calculator} label={t.pricing} onClick={() => setMobileOpen(false)} />
          <SidebarItem to="/audit" icon={FileLock2} label={t.audit} onClick={() => setMobileOpen(false)} />
          <SidebarItem to="/reports" icon={FileBarChart} label={t.reports} onClick={() => setMobileOpen(false)} />
          <SidebarItem to="/users" icon={Users} label={t.users} onClick={() => setMobileOpen(false)} />
          <SidebarItem to="/company" icon={Building} label={t.company} onClick={() => setMobileOpen(false)} />
          <SidebarItem to="/settings" icon={Settings} label={t.settings} onClick={() => setMobileOpen(false)} />
          <div className="my-2 border-t dark:border-slate-800"></div>
          <SidebarItem to="/test" icon={FlaskConical} label={t.testLab} onClick={() => setMobileOpen(false)} />
        </nav>

        <div className="p-4 border-t dark:border-slate-800">
          <button onClick={handleLogout} className="flex items-center gap-3 px-4 py-2 w-full text-sm font-medium text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors">
            <LogOut size={18} />
            {t.login === "Login" ? "Logout" : "Logga ut"} {/* Simple fallback */}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        <header className="h-16 bg-white dark:bg-slate-950 border-b dark:border-slate-800 flex items-center justify-between px-6">
          <button className="md:hidden" onClick={() => setMobileOpen(!mobileOpen)}>
            <Menu />
          </button>
          
          <div className="flex-1 flex justify-center">
            {state.settings.testMode && (
              <div className="bg-orange-100 text-orange-800 px-4 py-1 rounded-full text-sm font-bold border border-orange-200 animate-pulse">
                {t.testModeActive}
              </div>
            )}
          </div>
          
          <div className="flex items-center gap-4">
            <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
              {t.welcome}, {state.currentUser?.fullName}
            </span>
            <div className="h-8 w-8 rounded-full bg-accent text-white flex items-center justify-center font-bold">
              {state.currentUser?.username.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
};
