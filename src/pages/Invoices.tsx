





import React, { useContext, useState } from 'react';
import { AppContext } from '../App';
import type { Invoice, InvoiceLine, PaymentMethod } from '../types';
import { TRANSLATIONS } from '../constants';
import { Plus, Trash2, Printer, Edit, Mail, MessageSquare, CheckCircle, XCircle } from 'lucide-react';

export const Invoices: React.FC = () => {
  const { state, updateState, addAuditLog } = useContext(AppContext);
  const t = TRANSLATIONS[state.settings.language];
  const [view, setView] = useState<'list' | 'create'>('list');
  const [deleteReason, setDeleteReason] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  // New Invoice State
  const [newInvoice, setNewInvoice] = useState<Partial<Invoice>>({
    items: [],
    date: new Date().toISOString().split('T')[0],
    dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    shippingCost: 0,
    currency: 'SEK',
    paymentMethod: 'BANK_TRANSFER'
  });

  // BAS & VAT Logic
  const calculateTotals = (items: InvoiceLine[]) => {
    let netGoods = 0;
    let netShipping = 0;
    let vat = 0;
    let totalGross = 0;
    let totalShippingGross = 0;

    items.forEach(item => {
      // Inputs are Gross
      const grossPrice = item.unitPrice;
      const quantity = item.quantity;
      const shippingGross = item.shipping || 0;
      const discountMult = 1 - (item.discount || 0) / 100;

      // 1. Calculate Gross Amounts
      const lineGoodsGross = grossPrice * quantity * discountMult;
      const lineTotalGross = lineGoodsGross + shippingGross;

      // 2. Extract Net and VAT based on rate
      // Formula: Net = Gross / (1 + rate)
      const vatRateDec = item.vatRate / 100;
      
      const lineGoodsNet = lineGoodsGross / (1 + vatRateDec);
      const lineShippingNet = shippingGross / (1 + vatRateDec);
      
      const lineTotalNet = lineGoodsNet + lineShippingNet;
      const lineTotalVat = lineTotalGross - lineTotalNet;
      
      // Accumulate for BAS accounts
      netGoods += lineGoodsNet;
      netShipping += lineShippingNet; // Booked to 3520
      vat += lineTotalVat;            // Booked to 2611
      totalGross += lineTotalGross;   // Booked to 1510 or 1910
      totalShippingGross += shippingGross;
    });
    
    return { 
      netGoods,
      netShipping,
      netTotal: netGoods + netShipping,
      vat, 
      gross: totalGross,
      totalShippingGross 
    };
  };

  const handleSave = () => {
    if (!newInvoice.clientName?.trim()) {
      alert(t.clientNameRequired);
      return;
    }
    if (!newInvoice.items || newInvoice.items.length === 0) {
      alert(t.emptyInvoiceError);
      return;
    }

    const totals = calculateTotals(newInvoice.items || []);
    const updatedInventory = [...state.inventory];

    if (editingId) {
      // Handle Edit
      // Revert old inventory
      const oldInvoice = state.invoices.find(i => i.id === editingId);
      if (oldInvoice) {
        oldInvoice.items.forEach(line => {
          if (line.itemId) {
            const idx = updatedInventory.findIndex(i => i.id === line.itemId);
            if (idx > -1) updatedInventory[idx].quantity += line.quantity;
          }
        });
      }

      // Deduct new inventory
      newInvoice.items?.forEach(line => {
        if (line.itemId) {
          const idx = updatedInventory.findIndex(i => i.id === line.itemId);
          if (idx > -1) updatedInventory[idx].quantity -= line.quantity;
        }
      });

      const updatedInvoices = state.invoices.map(inv => {
        if (inv.id === editingId) {
          return {
            ...inv,
            ...newInvoice,
            shippingCost: totals.totalShippingGross,
            totalNet: totals.netTotal,
            totalVat: totals.vat,
            totalGross: totals.gross,
          } as Invoice;
        }
        return inv;
      });

      updateState({ invoices: updatedInvoices, inventory: updatedInventory });

    } else {
      // Handle Create with Strict Validation
      const seq = state.sequenceCounters.invoice;
      const nextId = `INV-${String(seq).padStart(5, '0')}`;
      
      // Strict Validation: Ensure ID is strictly greater than any existing numeric component
      const maxExistingId = state.invoices.reduce((max, inv) => {
        const numPart = parseInt(inv.id.replace('INV-', ''), 10);
        return !isNaN(numPart) && numPart > max ? numPart : max;
      }, 0);

      if (seq <= maxExistingId) {
        alert(`Error: Invoice Sequence corrupted. Attempted to create ID ${seq} but ${maxExistingId} exists. Please contact support to reset sequence.`);
        return;
      }
      
      if (state.invoices.some(inv => inv.id === nextId)) {
        alert("Error: Duplicate Invoice ID detected.");
        return;
      }

      const ocr = `${seq}9${Math.floor(10 + Math.random() * 90)}`; // Mock OCR generation
      const isPaidNow = newInvoice.paymentMethod === 'CASH_PAID_NOW' || newInvoice.paymentMethod === 'SWISH';
      
      const invoice: Invoice = {
        ...newInvoice as Invoice,
        id: nextId,
        ocrNumber: ocr,
        status: isPaidNow ? 'paid' : 'sent',
        shippingCost: totals.totalShippingGross,
        totalNet: totals.netTotal,
        totalVat: totals.vat,
        totalGross: totals.gross,
        clientName: newInvoice.clientName,
        clientAddress: newInvoice.clientAddress || '',
        clientCity: newInvoice.clientCity || '',
        clientZip: newInvoice.clientZip || '',
        clientPhone: newInvoice.clientPhone || '',
        clientEmail: newInvoice.clientEmail || ''
      };

      // Deduct inventory
      newInvoice.items?.forEach(line => {
        if (line.itemId) {
          const idx = updatedInventory.findIndex(i => i.id === line.itemId);
          if (idx > -1) updatedInventory[idx].quantity -= line.quantity;
        }
      });

      updateState({ 
        invoices: [...state.invoices, invoice],
        inventory: updatedInventory,
        sequenceCounters: {
            ...state.sequenceCounters,
            invoice: seq + 1
        }
      });
    }

    resetForm();
    setView('list');
  };

  const resetForm = () => {
    setNewInvoice({
      items: [],
      date: new Date().toISOString().split('T')[0],
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      shippingCost: 0,
      currency: 'SEK',
      clientName: '', clientPhone: '', clientEmail: '', clientAddress: '', clientZip: '', clientCity: '',
      paymentMethod: 'BANK_TRANSFER'
    });
    setEditingId(null);
  };

  const handleEdit = (inv: Invoice) => {
    setNewInvoice({...inv});
    setEditingId(inv.id);
    setView('create');
  };

  const handleDelete = () => {
    if (!deletingId || !deleteReason) return;
    
    const inv = state.invoices.find(i => i.id === deletingId);
    if (inv) {
      addAuditLog({
        user: state.currentUser?.username || 'unknown',
        action: 'DELETE_INVOICE',
        reason: deleteReason,
        dataSnapshot: inv
      });
      
      updateState({
        invoices: state.invoices.filter(i => i.id !== deletingId)
      });
    }
    setDeletingId(null);
    setDeleteReason('');
  };

  const addItemLine = () => {
    const items = newInvoice.items || [];
    setNewInvoice({ 
      ...newInvoice, 
      items: [...items, { id: Date.now().toString(), description: '', quantity: 1, unitPrice: 0, vatRate: 25, discount: 0, shipping: 0 }] 
    });
  };

  const toggleStatus = (inv: Invoice) => {
    const newStatus = inv.status === 'paid' ? 'sent' : 'paid';
    const updatedInvoices = state.invoices.map(i => i.id === inv.id ? { ...i, status: newStatus } : i);
    updateState({ invoices: updatedInvoices as Invoice[] });
  };

  const sendInvoice = (e: React.MouseEvent, inv: Invoice, method: 'email' | 'sms') => {
    e.stopPropagation();
    e.preventDefault();
    
    if (method === 'email') {
      if (!inv.clientEmail) {
        alert("No email address is set for this client. Please add an email before sending.");
        return;
      }
      const subject = encodeURIComponent(`Invoice ${inv.id}`);
      const body = encodeURIComponent(
        `Hello ${inv.clientName},\n\n` +
        `Here is your invoice ${inv.id}.\n` +
        `Total Amount: ${inv.totalGross.toFixed(2)} ${inv.currency || 'SEK'}\n` +
        `Due Date: ${inv.dueDate}\n\n` +
        `Best regards,\n${state.company.name}`
      );
      window.location.href = `mailto:${inv.clientEmail}?subject=${subject}&body=${body}`;
    } else {
      // SMS Logic
      if (!inv.clientPhone) {
        alert("No phone number provided for this client.");
        return;
      }
      const body = encodeURIComponent(`Invoice ${inv.id} from ${state.company.name}. Total: ${inv.totalGross.toFixed(2)} SEK. Due: ${inv.dueDate}`);
      // Using generic semicolon separator for multi-platform support
      window.location.href = `sms:${inv.clientPhone}?&body=${body}`;
    }
  };

  const handlePrint = (invoice: Invoice) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert("Please allow popups to print invoices.");
      return;
    }

    const company = state.company;
    const totals = calculateTotals(invoice.items);

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Invoice ${invoice.id}</title>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap');
          
          @page {
            size: A4 portrait;
            margin: 20mm;
          }

          body { 
            font-family: 'Inter', sans-serif; 
            font-size: 10pt; 
            color: #1e293b;
            margin: 0;
            padding: 0;
          }

          /* Structure for Fixed Header/Footer on Every Page */
          table.layout-table {
            width: 100%;
            border-collapse: collapse;
          }
          
          thead.layout-header {
            display: table-header-group;
          }
          
          tfoot.layout-footer {
            display: table-footer-group;
          }

          /* Header Content */
          .header-content {
            padding-bottom: 20px;
            border-bottom: 2px solid #f1f5f9;
            margin-bottom: 20px;
          }

          /* Footer Content */
          .footer-content {
            padding-top: 20px;
            border-top: 1px solid #e2e8f0;
            font-size: 8pt;
            color: #64748b;
            text-align: center;
          }

          /* Helper Classes */
          .flex-row { display: flex; justify-content: space-between; align-items: flex-start; }
          .text-right { text-align: right; }
          .font-bold { font-weight: 700; }
          .text-xl { font-size: 18pt; }
          .text-sm { font-size: 9pt; }
          .text-gray { color: #64748b; }
          .mb-4 { margin-bottom: 1rem; }
          .mt-2 { margin-top: 0.5rem; }
          
          /* Data Tables */
          .data-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
          .data-table th { background: #f8fafc; text-transform: uppercase; font-size: 8pt; padding: 8px; text-align: left; }
          .data-table td { padding: 8px; border-bottom: 1px solid #f1f5f9; }
          .data-table .num { text-align: right; }
          
          .totals-box { float: right; width: 40%; }
          .total-row { display: flex; justify-content: space-between; padding: 4px 0; }
          .grand-total { font-weight: bold; font-size: 12pt; border-top: 2px solid #e2e8f0; padding-top: 8px; margin-top: 4px; }
        </style>
      </head>
      <body>
        <table class="layout-table">
          <thead class="layout-header">
            <tr>
              <td>
                <div class="header-content">
                  <div class="flex-row">
                    <div>
                      <h1 class="text-xl font-bold">FAKTURA</h1>
                      <div class="mt-2 text-sm">Nr: ${invoice.id}</div>
                      ${invoice.ocrNumber ? `<div class="text-sm">OCR: ${invoice.ocrNumber}</div>` : ''}
                    </div>
                    <div class="text-right">
                      <div class="font-bold">${company.name}</div>
                      <div>${company.address}</div>
                      <div>${company.zip} ${company.city}</div>
                    </div>
                  </div>
                </div>
              </td>
            </tr>
          </thead>

          <tfoot class="layout-footer">
            <tr>
              <td>
                <div class="footer-content">
                  <div class="flex-row">
                     <div style="text-align: left">
                       <strong>${company.name}</strong><br>
                       Org.nr: ${company.orgNumber}<br>
                       Moms.nr: ${company.vatNumber}
                     </div>
                     <div style="text-align: center">
                       <strong>Kontakt</strong><br>
                       ${company.email}<br>
                       ${company.phone}
                     </div>
                     <div style="text-align: right">
                       <strong>Betalning</strong><br>
                       Bankgiro: ${company.bankAccount}<br>
                       Godkänd för F-skatt
                     </div>
                  </div>
                </div>
              </td>
            </tr>
          </tfoot>

          <tbody>
            <tr>
              <td>
                <!-- Main Body Content -->
                <div class="flex-row mb-4">
                  <div>
                    <div class="text-gray text-sm uppercase font-bold mb-2">Faktura till</div>
                    <div class="font-bold">${invoice.clientName}</div>
                    <div>${invoice.clientAddress}</div>
                    <div>${invoice.clientZip} ${invoice.clientCity}</div>
                  </div>
                  <div class="text-right text-sm">
                    <div class="total-row"><span class="text-gray">Fakturadatum:</span> <span>${invoice.date}</span></div>
                    <div class="total-row"><span class="text-gray">Förfallodatum:</span> <span>${invoice.dueDate}</span></div>
                    <div class="total-row"><span class="text-gray">Vår referens:</span> <span>${state.currentUser?.fullName}</span></div>
                    <div class="total-row"><span class="text-gray">Betalningsmetod:</span> <span>${invoice.paymentMethod?.replace('_', ' ')}</span></div>
                  </div>
                </div>

                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Beskrivning</th>
                      <th class="num">Antal</th>
                      <th class="num">A-pris</th>
                      <th class="num">Rabatt</th>
                      <th class="num">Frakt</th>
                      <th class="num">Moms %</th>
                      <th class="num">Belopp</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${invoice.items.map(item => {
                      const discountMult = 1 - (item.discount || 0)/100;
                      const rowGross = (item.quantity * item.unitPrice * discountMult) + (item.shipping || 0);
                      return `
                      <tr>
                        <td>${item.description}</td>
                        <td class="num">${item.quantity}</td>
                        <td class="num">${item.unitPrice.toFixed(2)}</td>
                        <td class="num">${item.discount > 0 ? item.discount + '%' : '-'}</td>
                        <td class="num">${item.shipping ? item.shipping.toFixed(2) : '-'}</td>
                        <td class="num">${item.vatRate}%</td>
                        <td class="num font-bold">${rowGross.toFixed(2)}</td>
                      </tr>
                    `}).join('')}
                  </tbody>
                </table>

                <div class="totals-box">
                  <div class="total-row">
                    <span class="text-gray">Netto (exkl. moms)</span>
                    <span>${totals.netTotal.toFixed(2)} SEK</span>
                  </div>
                  <div class="total-row">
                    <span class="text-gray">Moms (25%)</span>
                    <span>${totals.vat.toFixed(2)} SEK</span>
                  </div>
                  <div class="total-row grand-total">
                    <span>ATT BETALA</span>
                    <span>${totals.gross.toFixed(2)} SEK</span>
                  </div>
                </div>
                
                <div style="clear: both;"></div>
                
                <div style="margin-top: 40px; font-size: 9pt; color: #64748b;">
                  Vid betalning, vänligen ange OCR/Referensnummer: <strong>${invoice.ocrNumber || invoice.id}</strong>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </body>
      </html>
    `;

    printWindow.document.write(html);
    printWindow.document.close();
    setTimeout(() => {
      printWindow.focus();
      printWindow.print();
    }, 500);
  };

  if (view === 'create') {
    return (
      <div className="max-w-4xl mx-auto bg-white dark:bg-slate-800 p-8 rounded-xl shadow-lg">
        <h2 className="text-2xl font-bold mb-6 dark:text-white">
          {editingId ? t.editInvoice : t.createInvoice}
        </h2>
        
        {/* Client Info */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div className="space-y-4">
            <h3 className="font-semibold dark:text-white border-b pb-2">{t.client}</h3>
            <div>
              <label className="block text-sm text-slate-500 mb-1">Name <span className="text-red-500">*</span></label>
              <input type="text" placeholder="Client Name" className="w-full border p-2 rounded dark:bg-slate-700 dark:text-white" value={newInvoice.clientName || ''} onChange={e => setNewInvoice({...newInvoice, clientName: e.target.value})} />
            </div>
            <div className="grid grid-cols-2 gap-2">
               <div>
                  <label className="block text-sm text-slate-500 mb-1">{t.phone}</label>
                  <input type="text" placeholder="+46..." className="w-full border p-2 rounded dark:bg-slate-700 dark:text-white" value={newInvoice.clientPhone || ''} onChange={e => setNewInvoice({...newInvoice, clientPhone: e.target.value})} />
               </div>
               <div>
                  <label className="block text-sm text-slate-500 mb-1">{t.email}</label>
                  <input type="email" placeholder="client@email.com" className="w-full border p-2 rounded dark:bg-slate-700 dark:text-white" value={newInvoice.clientEmail || ''} onChange={e => setNewInvoice({...newInvoice, clientEmail: e.target.value})} />
               </div>
            </div>
            <div>
              <label className="block text-sm text-slate-500 mb-1">Address</label>
              <input type="text" placeholder="Street Address" className="w-full border p-2 rounded dark:bg-slate-700 dark:text-white" value={newInvoice.clientAddress || ''} onChange={e => setNewInvoice({...newInvoice, clientAddress: e.target.value})} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-sm text-slate-500 mb-1">Zip Code</label>
                <input type="text" placeholder="123 45" className="w-full border p-2 rounded dark:bg-slate-700 dark:text-white" value={newInvoice.clientZip || ''} onChange={e => setNewInvoice({...newInvoice, clientZip: e.target.value})} />
              </div>
              <div>
                <label className="block text-sm text-slate-500 mb-1">City</label>
                <input type="text" placeholder="Stockholm" className="w-full border p-2 rounded dark:bg-slate-700 dark:text-white" value={newInvoice.clientCity || ''} onChange={e => setNewInvoice({...newInvoice, clientCity: e.target.value})} />
              </div>
            </div>
          </div>
          
          <div className="space-y-4">
             <h3 className="font-semibold dark:text-white border-b pb-2">{t.invoiceDetails}</h3>
             {editingId && (
               <div className="bg-blue-50 dark:bg-blue-900/30 p-2 rounded text-sm text-blue-700 dark:text-blue-300 font-mono">
                 Editing Invoice {editingId}
               </div>
             )}
             <div>
               <label className="block text-sm text-slate-500 mb-1">Date</label>
               <input type="date" value={newInvoice.date} className="w-full border p-2 rounded dark:bg-slate-700 dark:text-white" onChange={e => setNewInvoice({...newInvoice, date: e.target.value})} />
             </div>
             <div>
               <label className="block text-sm text-slate-500 mb-1">Due Date</label>
               <input type="date" value={newInvoice.dueDate} className="w-full border p-2 rounded dark:bg-slate-700 dark:text-white" onChange={e => setNewInvoice({...newInvoice, dueDate: e.target.value})} />
             </div>
             <div>
                <label className="block text-sm text-slate-500 mb-1">{t.paymentMethod}</label>
                <select 
                  className="w-full border p-2 rounded dark:bg-slate-700 dark:text-white"
                  value={newInvoice.paymentMethod}
                  onChange={(e) => setNewInvoice({...newInvoice, paymentMethod: e.target.value as PaymentMethod})}
                >
                  <option value="BANK_TRANSFER">{t.methodBank}</option>
                  <option value="CASH_PAID_NOW">{t.methodCashNow}</option>
                  <option value="CASH_PAID_LATER">{t.methodCashLater}</option>
                  <option value="SWISH">{t.methodSwish}</option>
                  <option value="SWISH_PAID_LATER">{t.methodSwishLater}</option>
                </select>
             </div>
          </div>
        </div>

        {/* Lines */}
        <div className="mb-6">
          <h3 className="font-semibold mb-4 dark:text-white">Items</h3>
          <div className="grid grid-cols-12 gap-2 mb-2 px-1 font-medium text-sm text-slate-600 dark:text-slate-400">
             <div className="col-span-3">{t.description}</div>
             <div className="col-span-1 text-center">{t.quantity}</div>
             <div className="col-span-2 text-center">{t.price} (Ink Moms)</div>
             <div className="col-span-1 text-center">{t.discount}</div>
             <div className="col-span-2 text-center">{t.shipping}</div>
             <div className="col-span-2 text-center">{t.vatRate}</div>
             <div className="col-span-1"></div>
          </div>

          {newInvoice.items?.map((item, idx) => (
            <div key={item.id} className="grid grid-cols-12 gap-2 mb-2 items-center">
               <input 
                  className="col-span-3 border p-2 rounded dark:bg-slate-700 dark:text-white" 
                  placeholder={t.description}
                  value={item.description} 
                  onChange={(e) => {
                     const newItems = [...(newInvoice.items || [])];
                     newItems[idx].description = e.target.value;
                     setNewInvoice({...newInvoice, items: newItems});
                  }} 
               />
               <input 
                  type="number" 
                  className="col-span-1 border p-2 rounded dark:bg-slate-700 dark:text-white text-center" 
                  placeholder={t.quantity}
                  value={item.quantity} 
                  onChange={(e) => {
                     const newItems = [...(newInvoice.items || [])];
                     newItems[idx].quantity = Number(e.target.value);
                     setNewInvoice({...newInvoice, items: newItems});
                  }} 
               />
               <input 
                  type="number" 
                  className="col-span-2 border p-2 rounded dark:bg-slate-700 dark:text-white text-right" 
                  placeholder="Price (Inc VAT)"
                  value={item.unitPrice} 
                  onChange={(e) => {
                     const newItems = [...(newInvoice.items || [])];
                     newItems[idx].unitPrice = Number(e.target.value);
                     setNewInvoice({...newInvoice, items: newItems});
                  }} 
               />
                <input 
                  type="number" 
                  className="col-span-1 border p-2 rounded dark:bg-slate-700 dark:text-white text-center" 
                  placeholder="%"
                  value={item.discount} 
                  onChange={(e) => {
                     const newItems = [...(newInvoice.items || [])];
                     newItems[idx].discount = Number(e.target.value);
                     setNewInvoice({...newInvoice, items: newItems});
                  }} 
               />
               <input 
                  type="number" 
                  className="col-span-2 border p-2 rounded dark:bg-slate-700 dark:text-white text-right" 
                  placeholder={t.shipping}
                  value={item.shipping} 
                  onChange={(e) => {
                     const newItems = [...(newInvoice.items || [])];
                     newItems[idx].shipping = Number(e.target.value);
                     setNewInvoice({...newInvoice, items: newItems});
                  }} 
               />
               <div className="col-span-2 flex gap-2">
                 <select 
                    className="w-full border p-2 rounded dark:bg-slate-700 dark:text-white" 
                    value={item.vatRate} 
                    onChange={(e) => {
                       const newItems = [...(newInvoice.items || [])];
                       newItems[idx].vatRate = Number(e.target.value);
                       setNewInvoice({...newInvoice, items: newItems});
                    }}
                 >
                   <option value="25">25%</option>
                   <option value="0">0%</option>
                 </select>
               </div>
               <div className="col-span-1 flex justify-center">
                 <button className="text-red-500 hover:bg-red-50 p-2 rounded" onClick={() => {
                   const newItems = newInvoice.items?.filter((_, i) => i !== idx);
                   setNewInvoice({...newInvoice, items: newItems});
                 }}><Trash2 size={18}/></button>
               </div>
            </div>
          ))}
          
          <button onClick={addItemLine} className="text-sm text-accent flex items-center gap-1 mt-4 font-medium hover:underline">
            <Plus size={16}/> Add Line
          </button>
        </div>

        {/* Double Entry Preview (BAS) */}
        {(() => {
          const totals = calculateTotals(newInvoice.items || []);
          const isInstant = newInvoice.paymentMethod === 'CASH_PAID_NOW' || newInvoice.paymentMethod === 'SWISH';
          const isSwishLater = newInvoice.paymentMethod === 'SWISH_PAID_LATER';
          
          return (
            <div className="bg-slate-100 dark:bg-slate-900 p-4 rounded mb-6 text-sm text-slate-600 dark:text-slate-400 font-mono">
              <p className="font-bold border-b pb-1 mb-2">{t.bookkeepingPreview}</p>
              
              {/* Debit Side */}
              {isInstant ? (
                <div className="flex justify-between text-green-700 dark:text-green-400">
                  <span>1910 Kassa (Debit)</span>
                  <span>{totals.gross.toFixed(2)}</span>
                </div>
              ) : (
                <div className="flex justify-between text-green-700 dark:text-green-400">
                  <span>1510 Kundfordringar (Debit)</span>
                  <span>{totals.gross.toFixed(2)}</span>
                </div>
              )}

              {/* Credit Side */}
              <div className="flex justify-between text-blue-700 dark:text-blue-400">
                <span>3010 Förs. Varor (Credit)</span>
                <span>{totals.netGoods.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-blue-700 dark:text-blue-400">
                <span>3520 Fakturerade Frakter (Credit)</span>
                <span>{totals.netShipping.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-blue-700 dark:text-blue-400">
                <span>2611 Utgående Moms (Credit)</span>
                <span>{totals.vat.toFixed(2)}</span>
              </div>

              {/* Payment Preview */}
              {!isInstant && (
                 <div className="mt-2 pt-2 border-t border-slate-300 dark:border-slate-700">
                    <p className="text-xs italic mb-1 text-slate-500">Upon Payment ({newInvoice.paymentMethod?.replace('_',' ')}):</p>
                    {isSwishLater || newInvoice.paymentMethod === 'BANK_TRANSFER' ? (
                       <>
                        <div className="flex justify-between">
                          <span>1930 Bank/Swish (Debit)</span>
                          <span>{totals.gross.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-slate-500">
                          <span>1510 Kundfordringar (Credit)</span>
                          <span>{totals.gross.toFixed(2)}</span>
                        </div>
                       </>
                    ) : (
                        <>
                        <div className="flex justify-between">
                          <span>1910 Kassa (Debit)</span>
                          <span>{totals.gross.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-slate-500">
                          <span>1510 Kundfordringar (Credit)</span>
                          <span>{totals.gross.toFixed(2)}</span>
                        </div>
                       </>
                    )}
                 </div>
              )}
            </div>
          );
        })()}

        <div className="flex justify-end gap-4">
          <button onClick={() => { setView('list'); resetForm(); }} className="px-4 py-2 text-slate-500 hover:bg-slate-100 rounded transition-colors">{t.cancel}</button>
          <button onClick={handleSave} className="px-6 py-2 bg-accent text-white rounded-lg hover:bg-blue-600 shadow-md transition-all transform hover:scale-105">
            {editingId ? t.save : t.createInvoice}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold dark:text-white">{t.invoices}</h1>
        <button onClick={() => { resetForm(); setView('create'); }} className="bg-accent text-white px-4 py-2 rounded-lg flex items-center gap-2 shadow hover:bg-blue-600 transition-colors">
          <Plus size={20} /> {t.createInvoice}
        </button>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-slate-50 dark:bg-slate-900 border-b dark:border-slate-700">
            <tr>
              <th className="p-4 font-medium text-slate-500">ID</th>
              <th className="p-4 font-medium text-slate-500">{t.client}</th>
              <th className="p-4 font-medium text-slate-500">Date</th>
              <th className="p-4 font-medium text-slate-500 text-right">{t.amount}</th>
              <th className="p-4 font-medium text-slate-500">{t.status}</th>
              <th className="p-4 font-medium text-slate-500 text-right">{t.actions}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
            {state.invoices.map(inv => (
              <tr key={inv.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                <td className="p-4 dark:text-white">{inv.id}</td>
                <td className="p-4 dark:text-white">
                  <div className="font-medium">{inv.clientName}</div>
                  {inv.clientEmail && <div className="text-xs text-slate-400">{inv.clientEmail}</div>}
                </td>
                <td className="p-4 dark:text-white">{inv.date}</td>
                <td className="p-4 text-right font-medium dark:text-white">{inv.totalGross.toLocaleString()} SEK</td>
                <td className="p-4">
                  <button 
                    onClick={() => toggleStatus(inv)}
                    className={`px-2 py-1 rounded-full text-xs font-semibold uppercase flex items-center gap-1 transition-colors ${
                      inv.status === 'paid' 
                      ? 'bg-green-100 text-green-700 hover:bg-green-200' 
                      : 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200'
                    }`}
                  >
                    {inv.status === 'paid' ? <CheckCircle size={12}/> : <XCircle size={12}/>}
                    {inv.status}
                  </button>
                </td>
                <td className="p-4 flex justify-end gap-2">
                  <div className="flex items-center gap-1 border-r pr-2 mr-2 dark:border-slate-700">
                    <button onClick={(e) => sendInvoice(e, inv, 'email')} className="p-2 text-slate-400 hover:text-blue-500 transition-colors" title={t.sendEmail}>
                      <Mail size={18} />
                    </button>
                    <button onClick={(e) => sendInvoice(e, inv, 'sms')} className="p-2 text-slate-400 hover:text-green-500 transition-colors" title={t.sendSms}>
                      <MessageSquare size={18} />
                    </button>
                  </div>
                  <button onClick={() => handlePrint(inv)} className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors">
                    <Printer size={18} />
                  </button>
                  <button onClick={() => handleEdit(inv)} className="p-2 text-slate-400 hover:text-accent transition-colors" title={t.edit}>
                    <Edit size={18} />
                  </button>
                  <button onClick={() => setDeletingId(inv.id)} className="p-2 text-slate-400 hover:text-red-500 transition-colors" title={t.delete}>
                    <Trash2 size={18} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {state.invoices.length === 0 && <div className="p-8 text-center text-slate-500">No invoices yet.</div>}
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