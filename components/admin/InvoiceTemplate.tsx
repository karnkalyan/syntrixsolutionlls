import React from 'react';
import type { Invoice } from '../../types';
import { Printer, ArrowLeft } from 'lucide-react';
import { Button, Badge } from '../ui/shadcn';

interface InvoiceTemplateProps {
  invoice: Invoice;
  onBack: () => void;
}

const InvoiceTemplate: React.FC<InvoiceTemplateProps> = ({ invoice, onBack }) => {
  const subtotal = invoice.items.reduce((sum, item) => sum + item.quantity * item.price, 0);
  const totalPaid = (invoice.payments || []).reduce((sum, p) => sum + p.amount, 0);
  const balanceDue = Math.max(0, subtotal - totalPaid);

  return (
    <div className="space-y-4">
      {/* Screen-only Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={onBack}>
            <ArrowLeft className="h-4 w-4" />
            Back to Invoices
          </Button>
          <div>
            <h2 className="text-lg font-bold text-[#15253e]">Invoice {invoice.invoiceNumber}</h2>
            <p className="text-xs text-[#61728b]">Customer: {invoice.customerName}</p>
          </div>
        </div>
        <Button variant="default" size="sm" onClick={() => window.print()}>
          <Printer className="h-4 w-4" />
          Print Invoice
        </Button>
      </div>

      {/* Compact, Clean A4-Proportioned Invoice Sheet */}
      <div
        id="invoice-to-print"
        className="bg-white rounded-xl border border-[#e2e9f4] shadow-sm p-6 sm:p-8 max-w-4xl mx-auto text-[#15253e]"
      >
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start gap-4 pb-5 border-b border-[#e2e9f4]">
          <div>
            <img src="/logo.png" alt="Syntrix Solutions LLC" className="h-9 w-auto object-contain mb-2" />
            <p className="text-sm font-bold text-[#102243]">Syntrix Solutions LLC</p>
            <p className="text-xs text-[#61728b]">1001 Hensley St Ste H, Richmond, California 94801</p>
            <p className="text-xs text-[#61728b]">syntrixsolutionsllc@gmail.com · +1 (510) 850-7000</p>
          </div>
          <div className="sm:text-right">
            <p className="text-xs font-bold uppercase tracking-widest text-[#61728b]">Invoice</p>
            <p className="text-xl font-extrabold text-[#102243] mt-0.5">{invoice.invoiceNumber}</p>
            <div className="mt-1.5">
              <Badge
                variant={
                  invoice.status === 'Paid'
                    ? 'success'
                    : invoice.status === 'Pending'
                    ? 'warning'
                    : 'destructive'
                }
              >
                {invoice.status.toUpperCase()}
              </Badge>
            </div>
          </div>
        </div>

        {/* Billing Info & Dates */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-5 border-b border-[#edf1f7] text-xs">
          <div>
            <p className="font-bold uppercase tracking-wider text-[#61728b] mb-1">Bill To</p>
            <p className="text-sm font-bold text-[#182d4c]">{invoice.customerName}</p>
          </div>
          <div className="sm:text-right space-y-1">
            <p>
              <span className="text-[#61728b]">Issue Date: </span>
              <strong className="text-[#182d4c]">{invoice.issueDate}</strong>
            </p>
            <p>
              <span className="text-[#61728b]">Due Date: </span>
              <strong className="text-[#182d4c]">{invoice.dueDate}</strong>
            </p>
          </div>
        </div>

        {/* Line Items Table */}
        <div className="my-5 overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#f5f8fd] border-y border-[#e2e9f4] text-[#536b88] uppercase text-[11px]">
                <th className="py-2.5 px-3 font-bold">Description</th>
                <th className="py-2.5 px-3 font-bold text-center">Qty</th>
                <th className="py-2.5 px-3 font-bold text-right">Unit Price</th>
                <th className="py-2.5 px-3 font-bold text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#edf1f7]">
              {invoice.items.map((item) => (
                <tr key={item.id}>
                  <td className="py-2.5 px-3 font-medium text-[#182d4c]">{item.description}</td>
                  <td className="py-2.5 px-3 text-center text-[#425b7b]">{item.quantity}</td>
                  <td className="py-2.5 px-3 text-right text-[#425b7b] tabular-nums">
                    ${item.price.toFixed(2)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-semibold text-[#15253e] tabular-nums">
                    ${(item.quantity * item.price).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals */}
        <div className="flex justify-end">
          <div className="w-full sm:w-64 space-y-1.5 text-xs">
            <div className="flex justify-between text-[#61728b]">
              <span>Subtotal</span>
              <span className="font-semibold text-[#182d4c] tabular-nums">${subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-[#61728b]">
              <span>Tax</span>
              <span className="font-semibold text-[#182d4c] tabular-nums">$0.00</span>
            </div>
            {totalPaid > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Amount Paid</span>
                <span className="font-semibold tabular-nums">-${totalPaid.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm font-extrabold text-[#102243] pt-2 border-t border-[#d8e1ef]">
              <span>{invoice.status === 'Paid' ? 'Total Paid' : 'Balance Due'}</span>
              <span className="text-[#D52036] tabular-nums">
                ${(invoice.status === 'Paid' ? subtotal : balanceDue).toFixed(2)}
              </span>
            </div>
          </div>
        </div>

        {/* Compact Payment History */}
        {invoice.payments && invoice.payments.length > 0 && (
          <div className="mt-6 pt-5 border-t border-[#e2e9f4]">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#536b88] mb-2.5">
              Payment History
            </h3>
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#f5f8fd] border-y border-[#e2e9f4] text-[#536b88] text-[11px]">
                  <th className="py-2 px-3 font-bold">Date</th>
                  <th className="py-2 px-3 font-bold">Method</th>
                  <th className="py-2 px-3 font-bold">Transaction ID</th>
                  <th className="py-2 px-3 font-bold text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf1f7]">
                {invoice.payments.map((payment, index) => (
                  <tr key={index}>
                    <td className="py-2 px-3 text-[#425b7b]">{payment.date}</td>
                    <td className="py-2 px-3 text-[#425b7b]">{payment.method}</td>
                    <td className="py-2 px-3 font-mono text-[11px] text-[#61728b]">
                      {payment.transactionId || '—'}
                    </td>
                    <td className="py-2 px-3 text-right font-semibold text-[#15253e] tabular-nums">
                      ${payment.amount.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-6 pt-4 border-t border-[#edf1f7] text-[11px] text-[#61728b] flex justify-between">
          <span>Thank you for your business!</span>
          <span>Syntrix Solutions LLC</span>
        </div>
      </div>
    </div>
  );
};

export default InvoiceTemplate;
