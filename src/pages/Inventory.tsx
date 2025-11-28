import React, { useContext, useState } from 'react';
import { AppContext } from '../App';
import { TRANSLATIONS } from '../constants';
import type { InventoryItem } from '../types';
import { AlertTriangle, Package, Plus, Trash2 } from 'lucide-react';

export const Inventory: React.FC = () => {
  const { state, updateState } = useContext(AppContext);
  const t = TRANSLATIONS[state.settings.language];
  const [showAdd, setShowAdd] = useState(false);
  const [newItem, setNewItem] = useState<Partial<InventoryItem>>({
    name: '', costPrice: 0, sellPrice: 0, quantity: 0, minQuantity: 5, unit: 'st', status: 'active', type: 'material'
  });

  const handleAdd = () => {
    const item: InventoryItem = {
      ...newItem as InventoryItem,
      id: Math.random().toString(36).substr(2, 9)
    };
    updateState({ inventory: [...state.inventory, item] });
    setShowAdd(false);
    setNewItem({ name: '', costPrice: 0, sellPrice: 0, quantity: 0, minQuantity: 5, unit: 'st', status: 'active', type: 'material' });
  };

  const handleDelete = (id: string) => {
    updateState({ inventory: state.inventory.filter(i => i.id !== id) });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold dark:text-white">{t.inventory}</h1>
        <button onClick={() => setShowAdd(true)} className="bg-accent text-white px-4 py-2 rounded-lg flex items-center gap-2">
          <Plus size={20} /> Add Item
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {state.inventory.map(item => (
          <div key={item.id} className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700 relative">
            <div className="flex justify-between items-start mb-4">
              <div className="p-3 bg-blue-50 dark:bg-blue-900/30 rounded-lg text-blue-600 dark:text-blue-400">
                <Package size={24} />
              </div>
              <button onClick={() => handleDelete(item.id)} className="text-slate-300 hover:text-red-500"><Trash2 size={18} /></button>
            </div>
            
            <h3 className="font-bold text-lg dark:text-white">{item.name}</h3>
            <div className="text-sm text-slate-500 mb-4">{item.type}</div>
            
            <div className="flex justify-between items-center mb-2">
              <span className="text-slate-600 dark:text-slate-400">Quantity:</span>
              <span className={`font-mono font-bold ${item.quantity <= item.minQuantity ? 'text-red-500' : 'text-slate-900 dark:text-white'}`}>
                {item.quantity} {item.unit}
              </span>
            </div>
            
            <div className="flex justify-between items-center">
              <span className="text-slate-600 dark:text-slate-400">Cost:</span>
              <span className="text-slate-900 dark:text-white">{item.costPrice} SEK</span>
            </div>

            {item.quantity <= item.minQuantity && (
              <div className="absolute top-0 right-0 mt-2 mr-2">
                 <span className="flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                </span>
              </div>
            )}
            
             {item.quantity <= item.minQuantity && (
                <div className="mt-4 p-2 bg-red-50 dark:bg-red-900/20 text-red-600 text-xs rounded flex items-center gap-2">
                    <AlertTriangle size={14}/> {t.lowStock}
                </div>
            )}
          </div>
        ))}
      </div>

      {showAdd && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-slate-800 p-6 rounded-lg max-w-md w-full">
            <h3 className="text-lg font-bold mb-4 dark:text-white">Add Inventory</h3>
            <div className="space-y-3">
              <input type="text" placeholder="Name" className="w-full border p-2 rounded dark:bg-slate-700 dark:text-white" value={newItem.name} onChange={e => setNewItem({...newItem, name: e.target.value})} />
              <div className="flex gap-2">
                 <input type="number" placeholder="Cost" className="w-1/2 border p-2 rounded dark:bg-slate-700 dark:text-white" value={newItem.costPrice || ''} onChange={e => setNewItem({...newItem, costPrice: Number(e.target.value)})} />
                 <input type="number" placeholder="Qty" className="w-1/2 border p-2 rounded dark:bg-slate-700 dark:text-white" value={newItem.quantity || ''} onChange={e => setNewItem({...newItem, quantity: Number(e.target.value)})} />
              </div>
               <div className="flex gap-2">
                 <input type="text" placeholder="Unit (st, kg)" className="w-1/2 border p-2 rounded dark:bg-slate-700 dark:text-white" value={newItem.unit} onChange={e => setNewItem({...newItem, unit: e.target.value})} />
                 <select className="w-1/2 border p-2 rounded dark:bg-slate-700 dark:text-white" value={newItem.type} onChange={e => setNewItem({...newItem, type: e.target.value as any})}>
                   <option value="material">Material</option>
                   <option value="machine">Machine</option>
                 </select>
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => setShowAdd(false)} className="px-4 py-2 text-slate-500">{t.cancel}</button>
              <button onClick={handleAdd} className="px-4 py-2 bg-accent text-white rounded">Add</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};