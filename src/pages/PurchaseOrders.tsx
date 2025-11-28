
import React, { useContext, useState } from 'react';
import { AppContext } from '../App';
import type { PurchaseOrder, PurchaseOrderLine, InventoryItem } from '../types';
import { TRANSLATIONS } from '../constants';
import { Plus, Trash2, Printer, Edit, CheckCircle, Truck, PackageCheck, Archive } from 'lucide-react';

export const PurchaseOrders: React.FC = () => {
  const { state, updateState, addAuditLog } = useContext(AppContext);
  const t = TRANSLATIONS[state.settings.language];
  const [view, setView] = useState<'list' | 'create'>('list');
  const [deleteReason, setDeleteReason] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  // New PO State
  const [newOrder, setNewOrder] = useState<Partial<PurchaseOrder>>({
    items: [],
    date: new Date().toISOString().split('T')[0],
    supplierName: '',
    supplierAddress: '',
    supplierContact: '',
    status: 'ordered'
  });

  const calculateTotals = (items: PurchaseOrderLine[]) => {
    let net = 0;
    let vat = 0;

    items.forEach(item => {
      const lineTotal = item.quantity * item.unitCost;
      net += lineTotal;
      vat += lineTotal * (item.vatRate / 100);
    });
    
    return { net, vat, gross: net + vat };
  };

  const handleSave = () => {
    if (!newOrder.supplierName?.trim()) {
      alert(t.supplierNameRequired);
      return;
    }
    if (!newOrder.items || newOrder.items.length === 0) {
      alert("Order must have items.");
      return;
    }

    const totals = calculateTotals(newOrder.items);

    if (editingId) {
      // Handle Edit
      const updatedOrders = state.purchaseOrders.map(po => {
        if (po.id === editingId) {
          return {
            ...po,
            ...newOrder,
            totalNet: totals.net,
            totalVat: totals.vat,
            totalGross: totals.gross,
          } as PurchaseOrder;
        }
        return po;
      });

      updateState({ purchaseOrders: updatedOrders });
    } else {
      // Handle Create
      const seq = state.sequenceCounters.purchaseOrder;
      const nextId = `PO-${String(seq).padStart(5, '0')}`;
      
      const po: PurchaseOrder = {
        ...newOrder as PurchaseOrder,
        id: nextId,
        status: 'ordered',
        totalNet: totals.net,
        totalVat: totals.vat,
        totalGross: totals.gross,
      };

      updateState({ 
        purchaseOrders: [...state.purchaseOrders, po],
        sequenceCounters: {
            ...state.sequenceCounters,
            purchaseOrder: seq + 1
        }
      });
    }

    resetForm();
    setView('list');
  };

  const resetForm = () => {
    setNewOrder({
      items: [],
      date: new Date().toISOString().split('T')[0],
      supplierName: '',
      supplierAddress: '',
      supplierContact: '',
      status: 'ordered'
    });
    setEditingId(null);
  };

  const handleEdit = (po: PurchaseOrder) => {
    setNewOrder({...po});
    setEditingId(po.id);
    setView('create');
  };

  const handleDelete = () => {
    if (!deletingId || !deleteReason) return;
    
    const po = state.purchaseOrders.find(p => p.id === deletingId);
    if (po) {
      addAuditLog({
        user: state.currentUser?.username || 'unknown',
        action: 'DELETE_PO',
        reason: deleteReason,
        dataSnapshot: po
      });
      
      updateState({
        purchaseOrders: state.purchaseOrders.filter(p => p.id !== deletingId)
      });
    }
    setDeletingId(null);
    setDeleteReason('');
  };

  const addItemLine = () => {
    const items = newOrder.items || [];
    setNewOrder({ 
      ...newOrder, 
      items: [...items, { id: Date.now().toString(), description: '', quantity: 1, unitCost: 0, vatRate: 25 }] 
    });
  };

  const toggleStatus = (po: PurchaseOrder) => {
    const newStatus = po.status === 'received' ? 'ordered' : 'received';
    
    // Inventory Logic
    const updatedInventory = [...state.inventory];
    po.items.forEach(line => {
      if (line.inventoryId) {
        const itemIndex = updatedInventory.findIndex(i => i.id === line.inventoryId);
        if (itemIndex > -1) {
          if (newStatus === 'received') {
             // Increase inventory
             updatedInventory[itemIndex].quantity += line.quantity;
             // Optional: Update cost price if needed, but keeping simple for now
          } else {
             // Revert inventory (Marked back to ordered)
             updatedInventory[itemIndex].quantity -= line.quantity;
          }
        }
      }
    });

    const updatedOrders = state.purchaseOrders.map(p => p.id === po.id ? { ...p, status: newStatus } : p);
    
    updateState({ 
      purchaseOrders: updatedOrders as PurchaseOrder[],
      inventory: updatedInventory
    });
  };

  const handlePrint = (po: PurchaseOrder) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const company = state.company;

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Purchase Order ${po.id}</title>
        <script src="https://cdn.tailwindcss.com"></script>
        <style>body { font-family: 'Inter', sans-serif; }</style>
      </head>
      <body class="bg-white text-slate-900 p-12 max-w-4xl mx-auto">
        <div class="flex justify-between items-start mb-12">
          <div>
            <h1 class="text-4xl font-bold text-slate-800">INKÖPSORDER</h1>
            <p class="text-slate-500 mt-2">Nr: ${po.id}</p>
            <div class="mt-4"><span class="px-3 py-1 bg-slate-100 rounded-full text-sm font-semibold border uppercase">${po.status}</span></div>
          </div>
          <div class="text-right">
            <h2 class="font-bold text-xl">${company.name}</h2>
            <p>${company.address}</p>
            <p>${company.zip} ${company.city}</p>
          </div>
        </div>
        
        <div class="grid grid-cols-2 gap-12 mb-12">
          <div>
            <h3 class="text-sm font-bold uppercase text-slate-500 mb-2">Leverantör</h3>
            <p class="font-semibold text-lg">${po.supplierName}</p>
            <p>${po.supplierAddress || ''}</p>
            <p>${po.supplierContact || ''}</p>
          </div>
          <div class="text-right">
            <div class="flex justify-between border-b pb-1">
              <span class="text-slate-500">Datum:</span>
              <span class="font-medium">${po.date}</span>
            </div>
          </div>
        </div>

        <table class="w-full mb-8">
          <thead>
            <tr class="bg-slate-100 text-slate-600 text-sm uppercase">
              <th class="py-3 px-4 text-left">Beskrivning</th>
              <th class="py-3 px-4 text-right">Antal</th>
              <th class="py-3 px-4 text-right">À-pris</th>
              <th class="py-3 px-4 text-right">Belopp</th>
            </tr>
          </thead>
          <tbody class="divide-y">
            ${po.items.map(item => `
              <tr>
                <td class="py-3 px-4">${item.description}</td>
                <td class="py-3 px-4 text-right">${item.quantity}</td>
                <td class="py-3 px-4 text-right">${item.unitCost.toFixed(2)}</td>
                <td class="py-3 px-4 text-right">${(item.quantity * item.unitCost).toFixed(2)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        
        <div class="flex justify-end">
           <div class="w-1/3 text-right">
              <p class="text-xl font-bold">Total: ${po.totalGross.toFixed(2)} SEK</p>
           </div>
        </div>
      </body>
      </html>
    `;
    printWindow.document.write(html);
    printWindow.document.close();
    setTimeout(() => printWindow.print(), 500);
  };

  const handleInventorySelect = (idx: number, itemId: string) => {
    const selectedItem = state.inventory.find(i => i.id === itemId);
    const newItems = [...(newOrder.items || [])];
    if (selectedItem) {
      newItems[idx].inventoryId = selectedItem.id;
      newItems[idx].description = selectedItem.name;
      newItems[idx].unitCost = selectedItem.costPrice;
    } else {
      newItems[idx].inventoryId = undefined;
    }
    setNewOrder({...newOrder, items: newItems});
  };

  if (view === 'create') {
    return (
      <div className="max-w-4xl mx-auto bg-white dark:bg-slate-800 p-8 rounded-xl shadow-lg">
        <h2 className="text-2xl font-bold mb-6 dark:text-white">
          {editingId ? t.editPO : t.createPO}
        </h2>
        
        {/* Supplier Info */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div className="space-y-4">
            <h3 className="font-semibold dark:text-white border-b pb-2">{t.supplier}</h3>
            <div>
              <label className="block text-sm text-slate-500 mb-1">Name <span className="text-red-500">*</span></label>
              <input type="text" className="w-full border p-2 rounded dark:bg-slate-700 dark:text-white" value={newOrder.supplierName || ''} onChange={e => setNewOrder({...newOrder, supplierName: e.target.value})} />
            </div>
            <div>
              <label className="block text-sm text-slate-500 mb-1">Address</label>
              <input type="text" className="w-full border p-2 rounded dark:bg-slate-700 dark:text-white" value={newOrder.supplierAddress || ''} onChange={e => setNewOrder({...newOrder, supplierAddress: e.target.value})} />
            </div>
             <div>
              <label className="block text-sm text-slate-500 mb-1">Contact Info</label>
              <input type="text" className="w-full border p-2 rounded dark:bg-slate-700 dark:text-white" value={newOrder.supplierContact || ''} onChange={e => setNewOrder({...newOrder, supplierContact: e.target.value})} />
            </div>
          </div>
          
          <div className="space-y-4">
             <h3 className="font-semibold dark:text-white border-b pb-2">{t.orderDetails}</h3>
             <div>
               <label className="block text-sm text-slate-500 mb-1">Date</label>
               <input type="date" value={newOrder.date} className="w-full border p-2 rounded dark:bg-slate-700 dark:text-white" onChange={e => setNewOrder({...newOrder, date: e.target.value})} />
             </div>
          </div>
        </div>

        {/* Lines */}
        <div className="mb-6">
          <h3 className="font-semibold mb-4 dark:text-white">Items</h3>
          <div className="grid grid-cols-12 gap-2 mb-2 px-1 font-medium text-sm text-slate-600 dark:text-slate-400">
             <div className="col-span-4">{t.description}</div>
             <div className="col-span-2 text-center">{t.quantity}</div>
             <div className="col-span-2 text-center">{t.cost}</div>
             <div className="col-span-2 text-center">{t.vatRate}</div>
             <div className="col-span-2"></div>
          </div>

          {newOrder.items?.map((item, idx) => (
            <div key={item.id} className="grid grid-cols-12 gap-2 mb-2 items-center">
               <div className="col-span-4 flex flex-col gap-1">
                 <select 
                   className="text-xs border p-1 rounded dark:bg-slate-700 dark:text-white"
                   value={item.inventoryId || ''}
                   onChange={(e) => handleInventorySelect(idx, e.target.value)}
                 >
                   <option value="">Select from Inventory...</option>
                   {state.inventory.map(inv => <option key={inv.id} value={inv.id}>{inv.name}</option>)}
                 </select>
                 <input 
                    className="border p-2 rounded dark:bg-slate-700 dark:text-white" 
                    placeholder={t.description}
                    value={item.description} 
                    onChange={(e) => {
                       const newItems = [...(newOrder.items || [])];
                       newItems[idx].description = e.target.value;
                       setNewOrder({...newOrder, items: newItems});
                    }} 
                 />
               </div>
               <input 
                  type="number" 
                  className="col-span-2 border p-2 rounded dark:bg-slate-700 dark:text-white text-center" 
                  value={item.quantity} 
                  onChange={(e) => {
                     const newItems = [...(newOrder.items || [])];
                     newItems[idx].quantity = Number(e.target.value);
                     setNewOrder({...newOrder, items: newItems});
                  }} 
               />
               <input 
                  type="number" 
                  className="col-span-2 border p-2 rounded dark:bg-slate-700 dark:text-white text-right" 
                  value={item.unitCost} 
                  onChange={(e) => {
                     const newItems = [...(newOrder.items || [])];
                     newItems[idx].unitCost = Number(e.target.value);
                     setNewOrder({...newOrder, items: newItems});
                  }} 
               />
               <select 
                  className="col-span-2 border p-2 rounded dark:bg-slate-700 dark:text-white" 
                  value={item.vatRate} 
                  onChange={(e) => {
                     const newItems = [...(newOrder.items || [])];
                     newItems[idx].vatRate = Number(e.target.value);
                     setNewOrder({...newOrder, items: newItems});
                  }}
               >
                 <option value="25">25%</option>
                 <option value="12">12%</option>
                 <option value="6">6%</option>
                 <option value="0">0%</option>
               </select>
               <div className="col-span-2 flex justify-center">
                 <button className="text-red-500 hover:bg-red-50 p-2 rounded" onClick={() => {
                   const newItems = newOrder.items?.filter((_, i) => i !== idx);
                   setNewOrder({...newOrder, items: newItems});
                 }}><Trash2 size={18}/></button>
               </div>
            </div>
          ))}
          
          <button onClick={addItemLine} className="text-sm text-accent flex items-center gap-1 mt-4 font-medium hover:underline">
            <Plus size={16}/> Add Line
          </button>
        </div>

        {/* Double Entry Preview */}
        <div className="bg-slate-100 dark:bg-slate-900 p-4 rounded mb-6 text-sm text-slate-600 dark:text-slate-400 font-mono">
          <p><strong>Double Entry Preview (Inköp):</strong></p>
          <p>Dr 4000 Inköp varor: {calculateTotals(newOrder.items || []).net.toFixed(2)} SEK</p>
          <p>Dr 2641 Ingående moms: {calculateTotals(newOrder.items || []).vat.toFixed(2)} SEK</p>
          <p>Cr 2440 Lev.skulder: {calculateTotals(newOrder.items || []).gross.toFixed(2)} SEK</p>
        </div>

        <div className="flex justify-end gap-4">
          <button onClick={() => { setView('list'); resetForm(); }} className="px-4 py-2 text-slate-500 hover:bg-slate-100 rounded transition-colors">{t.cancel}</button>
          <button onClick={handleSave} className="px-6 py-2 bg-accent text-white rounded-lg hover:bg-blue-600 shadow-md transition-all">
            {editingId ? t.save : t.createPO}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold dark:text-white">{t.purchaseOrders}</h1>
        <button onClick={() => { resetForm(); setView('create'); }} className="bg-accent text-white px-4 py-2 rounded-lg flex items-center gap-2 shadow hover:bg-blue-600 transition-colors">
          <Plus size={20} /> {t.createPO}
        </button>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-slate-50 dark:bg-slate-900 border-b dark:border-slate-700">
            <tr>
              <th className="p-4 font-medium text-slate-500">ID</th>
              <th className="p-4 font-medium text-slate-500">{t.supplier}</th>
              <th className="p-4 font-medium text-slate-500">Date</th>
              <th className="p-4 font-medium text-slate-500 text-right">{t.amount}</th>
              <th className="p-4 font-medium text-slate-500">{t.status}</th>
              <th className="p-4 font-medium text-slate-500 text-right">{t.actions}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
            {state.purchaseOrders.map(po => (
              <tr key={po.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                <td className="p-4 dark:text-white">{po.id}</td>
                <td className="p-4 dark:text-white">
                  <div className="font-medium">{po.supplierName}</div>
                </td>
                <td className="p-4 dark:text-white">{po.date}</td>
                <td className="p-4 text-right font-medium dark:text-white">{po.totalGross.toFixed(2)} SEK</td>
                <td className="p-4">
                  <button 
                    onClick={() => toggleStatus(po)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold uppercase flex items-center gap-1 transition-colors ${
                      po.status === 'received' 
                      ? 'bg-green-100 text-green-700 hover:bg-green-200' 
                      : 'bg-blue-100 text-blue-700 hover:bg-blue-200'
                    }`}
                  >
                    {po.status === 'received' ? <PackageCheck size={14}/> : <Truck size={14}/>}
                    {po.status === 'received' ? t.received : t.ordered}
                  </button>
                </td>
                <td className="p-4 flex justify-end gap-2">
                  <button onClick={() => handlePrint(po)} className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors">
                    <Printer size={18} />
                  </button>
                  <button onClick={() => handleEdit(po)} className="p-2 text-slate-400 hover:text-accent transition-colors" title={t.edit}>
                    <Edit size={18} />
                  </button>
                  <button onClick={() => setDeletingId(po.id)} className="p-2 text-slate-400 hover:text-red-500 transition-colors" title={t.delete}>
                    <Trash2 size={18} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {state.purchaseOrders.length === 0 && <div className="p-8 text-center text-slate-500">No purchase orders found.</div>}
      </div>

      {/* Delete Confirmation Modal */}
      {deletingId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-slate-800 p-6 rounded-lg max-w-sm w-full">
            <h3 className="text-lg font-bold mb-4 dark:text-white">Confirm Deletion</h3>
            <p className="mb-4 text-slate-600 dark:text-slate-300">Deletion requires a reason for the Audit Log.</p>
            <textarea 
              className="w-full border p-2 rounded mb-4 dark:bg-slate-700 dark:text-white" 
              placeholder="Reason..." 
              value={deleteReason} 
              onChange={e => setDeleteReason(e.target.value)}
            />
            <div className="flex justify-end gap-3">
              <button onClick={() => setDeletingId(null)} className="px-4 py-2 text-slate-500 hover:bg-slate-100 rounded">{t.cancel}</button>
              <button onClick={handleDelete} className="px-4 py-2 bg-red-500 text-white rounded disabled:opacity-50 hover:bg-red-600" disabled={!deleteReason}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};