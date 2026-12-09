import React from 'react';
import type { POSSale } from '../../types';
import { Printer, Download, X, CheckCircle2 } from 'lucide-react';

interface POSReceiptModalProps {
  sale: POSSale | null;
  onClose: () => void;
  onNewSale: () => void;
}

export const POSReceiptModal: React.FC<POSReceiptModalProps> = ({ sale, onClose, onNewSale }) => {
  if (!sale) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadText = () => {
    const lines = [
      '========================================',
      '           DURY ATELIER & BOUTIQUE      ',
      '         Handcrafted with intention     ',
      '      Gulberg III, Lahore, Pakistan     ',
      '========================================',
      `Receipt No: ${sale.receiptNumber}`,
      `Date/Time : ${new Date(sale.timestamp).toLocaleString()}`,
      `Cashier   : ${sale.cashier}`,
      `Customer  : ${sale.customerName || 'Walk-in Guest'} (${sale.customerPhone || 'N/A'})`,
      '----------------------------------------',
      'ITEMS ORDERED:',
      ...sale.items.map(
        (i) => `${i.productName} [${i.size}, ${i.color}]\n  ${i.quantity} x Rs. ${i.unitPrice.toLocaleString()} = Rs. ${i.lineTotal.toLocaleString()}`
      ),
      '----------------------------------------',
      `Subtotal        : Rs. ${sale.subtotal.toLocaleString()}`,
      sale.discountAmount > 0 ? `Discount (${sale.discountPercent}%)  : -Rs. ${sale.discountAmount.toLocaleString()}` : '',
      sale.taxAmount > 0 ? `Sales Tax (${sale.taxPercent}%) : Rs. ${sale.taxAmount.toLocaleString()}` : '',
      `GRAND TOTAL     : Rs. ${sale.grandTotal.toLocaleString()}`,
      `Payment Method  : ${sale.paymentMethod}`,
      sale.tenderedAmount ? `Cash Tendered   : Rs. ${sale.tenderedAmount.toLocaleString()}` : '',
      sale.changeAmount ? `Change Returned : Rs. ${sale.changeAmount.toLocaleString()}` : '',
      '========================================',
      '   Thank you for treasuring slow fashion',
      '  Exchange within 7 days with this slip ',
      '========================================',
    ].filter(Boolean);

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${sale.receiptNumber}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="animate-slide-up"
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: '#FFFFFF',
          width: '95%',
          maxWidth: '460px',
          maxHeight: '92vh',
          borderRadius: 'var(--card-radius)',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.25)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Top Control Bar (Hidden when printing) */}
        <div
          className="no-print"
          style={{
            padding: '1rem 1.25rem',
            backgroundColor: 'var(--color-forest)',
            color: 'var(--color-ivory)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.85rem' }}>
            <CheckCircle2 size={18} color="var(--color-champagne)" />
            <span style={{ fontWeight: 600 }}>Sale Completed & Logged</span>
          </div>

          <button onClick={onClose} style={{ color: 'var(--color-ivory)', padding: '0.2rem' }}>
            <X size={18} />
          </button>
        </div>

        {/* Printable Thermal Receipt Area */}
        <div
          className="printable-receipt-area"
          style={{
            overflowY: 'auto',
            padding: '1.75rem',
            backgroundColor: '#FFFFFF',
            color: '#1b1b1b',
            fontFamily: 'monospace',
            fontSize: '0.82rem',
            lineHeight: 1.45,
          }}
        >
          {/* Logo & Header */}
          <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
            <img
              src="/images/dury-logo.jpeg"
              alt="DURY"
              style={{ height: '48px', margin: '0 auto 0.5rem auto', display: 'block' }}
            />
            <div style={{ fontWeight: 700, fontSize: '1rem', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
              DURY ATELIER & BOUTIQUE
            </div>
            <div style={{ fontSize: '0.72rem', color: '#666', fontStyle: 'italic', marginTop: '2px' }}>
              Handcrafted with intention
            </div>
            <div style={{ fontSize: '0.72rem', color: '#555', marginTop: '2px' }}>
              Gulberg III, M.M. Alam Road, Lahore
            </div>
            <div style={{ fontSize: '0.72rem', color: '#555' }}>
              WhatsApp: +92 300 8472910 &bull; dury.pk
            </div>
          </div>

          <div style={{ borderTop: '1px dashed #777', borderBottom: '1px dashed #777', padding: '0.6rem 0', margin: '0.8rem 0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Receipt: <strong>{sale.receiptNumber}</strong></span>
              <span>{new Date(sale.timestamp).toLocaleDateString()}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '3px' }}>
              <span>Cashier: {sale.cashier}</span>
              <span>{new Date(sale.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
            {sale.customerName && (
              <div style={{ marginTop: '3px' }}>
                Customer: <strong>{sale.customerName}</strong> {sale.customerPhone ? `(${sale.customerPhone})` : ''}
              </div>
            )}
          </div>

          {/* Items Table */}
          <div style={{ marginBottom: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, borderBottom: '1px solid #ddd', paddingBottom: '4px', marginBottom: '6px' }}>
              <span style={{ flex: 2 }}>ITEM / SIZE</span>
              <span style={{ flex: 1, textAlign: 'center' }}>QTY</span>
              <span style={{ flex: 1, textAlign: 'right' }}>PRICE</span>
              <span style={{ flex: 1, textAlign: 'right' }}>TOTAL</span>
            </div>

            {sale.items.map((item, idx) => (
              <div key={idx} style={{ marginBottom: '6px', fontSize: '0.78rem' }}>
                <div style={{ fontWeight: 600 }}>{item.productName}</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#555' }}>
                  <span style={{ flex: 2 }}>{item.size} / {item.color}</span>
                  <span style={{ flex: 1, textAlign: 'center' }}>{item.quantity}</span>
                  <span style={{ flex: 1, textAlign: 'right' }}>{item.unitPrice.toLocaleString()}</span>
                  <span style={{ flex: 1, textAlign: 'right', fontWeight: 600, color: '#000' }}>
                    {item.lineTotal.toLocaleString()}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Financial Breakdown */}
          <div style={{ borderTop: '1px dashed #777', paddingTop: '0.6rem', marginBottom: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '3px' }}>
              <span>Subtotal:</span>
              <span>Rs. {sale.subtotal.toLocaleString()}</span>
            </div>

            {sale.discountAmount > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '3px', color: '#263D32' }}>
                <span>Discount ({sale.discountPercent}%):</span>
                <span>-Rs. {sale.discountAmount.toLocaleString()}</span>
              </div>
            )}

            {sale.taxAmount > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '3px' }}>
                <span>Sales Tax ({sale.taxPercent}%):</span>
                <span>Rs. {sale.taxAmount.toLocaleString()}</span>
              </div>
            )}

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontWeight: 700,
                fontSize: '1rem',
                borderTop: '1px solid #111',
                paddingTop: '6px',
                marginTop: '6px',
              }}
            >
              <span>TOTAL DUE:</span>
              <span>Rs. {sale.grandTotal.toLocaleString()}</span>
            </div>

            <div style={{ marginTop: '8px', paddingTop: '6px', borderTop: '1px dotted #aaa', fontSize: '0.76rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Payment Mode:</span>
                <span style={{ fontWeight: 600 }}>{sale.paymentMethod}</span>
              </div>
              {sale.tenderedAmount !== undefined && (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Cash Received:</span>
                  <span>Rs. {sale.tenderedAmount.toLocaleString()}</span>
                </div>
              )}
              {sale.changeAmount !== undefined && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, color: '#263D32' }}>
                  <span>Change Given:</span>
                  <span>Rs. {sale.changeAmount.toLocaleString()}</span>
                </div>
              )}
            </div>
          </div>

          {/* Receipt Footer */}
          <div style={{ textAlign: 'center', borderTop: '1px dashed #777', paddingTop: '0.8rem', fontSize: '0.72rem', color: '#555' }}>
            <p style={{ margin: 0 }}>*** THANK YOU FOR VISITING DURY ***</p>
            <p style={{ margin: '2px 0 0 0' }}>Bespoke, hand-embroidered slow garments.</p>
            <p style={{ margin: '2px 0 0 0' }}>Exchanges accepted within 7 days with original tag & receipt.</p>
          </div>
        </div>

        {/* Action Buttons (Hidden when printing) */}
        <div
          className="no-print"
          style={{
            padding: '1rem 1.25rem',
            borderTop: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--color-sand-light)',
            display: 'flex',
            gap: '0.75rem',
          }}
        >
          <button
            onClick={handlePrint}
            className="btn-primary"
            style={{ flex: 1, padding: '0.75rem', fontSize: '0.84rem' }}
          >
            <Printer size={16} />
            <span>Print Receipt</span>
          </button>

          <button
            onClick={handleDownloadText}
            className="btn-secondary"
            style={{ padding: '0.75rem', fontSize: '0.84rem' }}
            title="Download plain text receipt"
          >
            <Download size={16} />
          </button>

          <button
            onClick={() => {
              onClose();
              onNewSale();
            }}
            className="btn-champagne"
            style={{ padding: '0.75rem 1rem', fontSize: '0.84rem' }}
          >
            New Sale (F2)
          </button>
        </div>
      </div>
    </div>
  );
};
