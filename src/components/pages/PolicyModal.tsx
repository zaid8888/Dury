import {appPath} from '../../lib/paths'
import {useContent} from '../../lib/site'
import React, { useState } from 'react';
import { X, Truck, RotateCcw, HelpCircle, Mail, MapPin, MessageSquare } from 'lucide-react';

interface PolicyModalProps {
  initialTab?: 'shipping' | 'returns' | 'faq' | 'contact' | 'privacy' | 'terms';
  isOpen: boolean;
  onClose: () => void;
}

export const PolicyModal: React.FC<PolicyModalProps> = ({
  initialTab = 'shipping',
  isOpen,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'shipping' | 'returns' | 'faq' | 'contact' | 'privacy' | 'terms'>(initialTab);

  const copy=useContent()
  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="animate-slide-up"
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: 'var(--color-ivory)',
          width: '95%',
          maxWidth: '780px',
          maxHeight: '90vh',
          borderRadius: 'var(--card-radius)',
          boxShadow: '0 24px 60px rgba(27, 43, 35, 0.25)',
          border: '1px solid var(--border-subtle)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Top Header */}
        <div
          style={{
            padding: '1.25rem 1.75rem',
            borderBottom: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--color-sand-light)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <img src={appPath('/images/dury-logo.jpeg')} alt="DURY" style={{ height: '32px' }} />
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.35rem', color: 'var(--color-forest)', margin: 0 }}>
              Client Care & Policies
            </h3>
          </div>

          <button onClick={onClose} aria-label="Close" style={{ padding: '0.4rem', color: 'var(--color-forest)' }}>
            <X size={20} />
          </button>
        </div>

        {/* Tab Navigation */}
        <div
          style={{
            display: 'flex',
            borderBottom: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--color-sand)',
            overflowX: 'auto',
          }}
        >
          {[
            { id: 'shipping', label: 'Shipping & Delivery', icon: <Truck size={15} /> },
            { id: 'returns', label: 'Returns & Exchanges', icon: <RotateCcw size={15} /> },
            { id: 'faq', label: 'Frequently Asked Questions', icon: <HelpCircle size={15} /> },
            { id: 'privacy', label: 'Privacy', icon: <HelpCircle size={15} /> },
            { id: 'terms', label: 'Terms', icon: <HelpCircle size={15} /> },
            { id: 'contact', label: 'Contact & Atelier', icon: <Mail size={15} /> },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
                padding: '0.85rem 1.25rem',
                fontSize: '0.82rem',
                fontWeight: activeTab === tab.id ? 700 : 500,
                backgroundColor: activeTab === tab.id ? 'var(--color-ivory)' : 'transparent',
                color: activeTab === tab.id ? 'var(--color-forest)' : 'var(--color-charcoal)',
                borderBottom: activeTab === tab.id ? '2px solid var(--color-forest)' : '2px solid transparent',
                whiteSpace: 'nowrap',
              }}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Body Content */}
        <div style={{ overflowY: 'auto', padding: '1.75rem', fontSize: '0.9rem', lineHeight: 1.7, color: 'var(--color-charcoal)' }}>
          {copy[activeTab]?<p style={{whiteSpace:'pre-wrap'}}>{copy[activeTab]}</p>:<>
          {activeTab==='privacy'&&<><h3>Privacy in this demo</h3>
            <p>Use sample details. Account profiles, saved bags, newsletter requests and orders are stored in Supabase. This browser also stores session and shopping data. Authorized staff can access customer and order details. Approved product reviews are public.</p>
            <p>To unsubscribe, open Rewards in your account. Sign out before leaving a shared device.</p></>}
          {activeTab==='terms'&&<><h3>Demo storefront</h3>
            <p>Orders are for testing. They can reserve demo inventory. No live card payment or dispatch is offered. Use sample details and never enter real payment credentials.</p></>}
          {activeTab === 'shipping' && (
            <div>
              <h3 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-forest)', fontSize: '1.6rem', marginBottom: '0.75rem' }}>
                Shipping & Delivery Timelines
              </h3>
              <p style={{ marginBottom: '1rem' }}>
                All DURY garments are prepared with personal care in our Lahore atelier. We partner with reliable courier services to ensure timely, safe delivery.
              </p>

              <div style={{ backgroundColor: 'var(--color-sand-light)', padding: '1rem', borderRadius: '4px', border: '1px solid var(--border-subtle)', marginBottom: '1.25rem' }}>
                <h4 style={{ fontWeight: 600, color: 'var(--color-forest)', marginBottom: '0.35rem' }}>Domestic Pakistan Orders:</h4>
                <ul style={{ paddingLeft: '1.25rem', margin: 0 }}>
                  <li><strong>Standard Delivery:</strong> Rates depend on your destination. Standard shipping in Pakistan is complimentary from Rs. 20,000.</li>
                  <li><strong>Express Priority:</strong> See checkout for express pricing and availability.</li>
                  <li><strong>Cash on Delivery (COD):</strong> Available throughout all major cities in Pakistan.</li>
                </ul>
              </div>

              <div style={{ backgroundColor: 'var(--color-sand-light)', padding: '1rem', borderRadius: '4px', border: '1px solid var(--border-subtle)' }}>
                <h4 style={{ fontWeight: 600, color: 'var(--color-forest)', marginBottom: '0.35rem' }}>International deliveries</h4>
                <ul style={{ paddingLeft: '1.25rem', margin: 0 }}>
                  <li>Dispatched via DHL or FedEx Express (7 to 10 working days).</li>
                  <li>Enter your country and city at checkout to check availability and rates.</li>
                  <li>Please note that local import duties or taxes are the responsibility of the recipient.</li>
                </ul>
              </div>
            </div>
          )}

          {activeTab === 'returns' && (
            <div>
              <h3 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-forest)', fontSize: '1.6rem', marginBottom: '0.75rem' }}>
                Returns & Exchanges Policy
              </h3>
              <p style={{ marginBottom: '1rem' }}>
                We want you to treasure every DURY garment. If your ordered item is not fitting as desired, we offer straightforward exchange options:
              </p>

              <ul style={{ paddingLeft: '1.25rem', marginBottom: '1.25rem' }}>
                <li><strong>7-Day Exchange Window:</strong> You may exchange regular pret items within 7 days of receiving your parcel.</li>
                <li><strong>Garment Condition:</strong> Items must be unwashed, unworn, and returned in their original packaging with atelier tags intact.</li>
                <li><strong>Custom Stitched Orders:</strong> Garments tailored to bespoke measurements cannot be refunded, but we gladly offer complimentary alteration adjustments to achieve your desired fit.</li>
                <li><strong>In-Store POS Purchases:</strong> Items purchased at our physical boutique may be exchanged at the cashier desk upon presenting your thermal sales receipt.</li>
              </ul>
            </div>
          )}

          {activeTab === 'faq' && (
            <div>
              <h3 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-forest)', fontSize: '1.6rem', marginBottom: '1rem' }}>
                Frequently Asked Questions
              </h3>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div style={{ backgroundColor: 'var(--color-sand-light)', padding: '1rem', borderRadius: '4px' }}>
                  <h4 style={{ fontWeight: 600, color: 'var(--color-forest)', marginBottom: '0.25rem' }}>How do I choose custom sizing?</h4>
                  <p style={{ margin: 0, fontSize: '0.86rem' }}>Select &ldquo;Custom Fit&rdquo; in the size options. In checkout notes or via WhatsApp, provide your bust, shirt length, and shoulder measurements. Our master tailor will cut the garment to your proportions.</p>
                </div>

                <div style={{ backgroundColor: 'var(--color-sand-light)', padding: '1rem', borderRadius: '4px' }}>
                  <h4 style={{ fontWeight: 600, color: 'var(--color-forest)', marginBottom: '0.25rem' }}>How should I care for raw silk and organza?</h4>
                  <p style={{ margin: 0, fontSize: '0.86rem' }}>Pure mulberry raw silk and hand-worked organza should always be dry cleaned by a luxury garment specialist. Avoid perfume sprays directly on zari threadwork.</p>
                </div>

                <div style={{ backgroundColor: 'var(--color-sand-light)', padding: '1rem', borderRadius: '4px' }}>
                  <h4 style={{ fontWeight: 600, color: 'var(--color-forest)', marginBottom: '0.25rem' }}>Are items synced between the physical boutique and online store?</h4>
                  <p style={{ margin: 0, fontSize: '0.86rem' }}>Yes! Our integrated POS system deducts stock immediately upon in-store checkout, ensuring real-time inventory synchronization across both sales channels.</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'contact' && (
            <div>
              <h3 style={{ fontFamily: 'var(--font-heading)', color: 'var(--color-forest)', fontSize: '1.6rem', marginBottom: '0.75rem' }}>
                Visit Our Atelier or Contact Us
              </h3>
              <p style={{ marginBottom: '1.5rem' }}>
                We welcome visitors to our boutique showroom for personal fabric consultations, bridal appointments, and ready-to-wear purchases.
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
                <div style={{ backgroundColor: 'var(--color-sand-light)', padding: '1.25rem', borderRadius: '4px', border: '1px solid var(--border-subtle)' }}>
                  <MapPin size={20} color="var(--color-forest)" style={{ marginBottom: '0.5rem' }} />
                  <h4 style={{ fontWeight: 600, color: 'var(--color-forest)', marginBottom: '0.25rem' }}>Atelier Showroom:</h4>
                  <p style={{ margin: 0, fontSize: '0.85rem' }}>
                    Plot 14-B, Block C-3, M.M. Alam Road,<br />
                    Gulberg III, Lahore, Pakistan.
                  </p>
                  <p style={{ fontSize: '0.78rem', color: 'var(--color-muted-text)', marginTop: '0.4rem' }}>
                    Monday – Saturday: 11:00 AM – 9:00 PM
                  </p>
                </div>

                <div style={{ backgroundColor: 'var(--color-sand-light)', padding: '1.25rem', borderRadius: '4px', border: '1px solid var(--border-subtle)' }}>
                  <MessageSquare size={20} color="var(--color-forest)" style={{ marginBottom: '0.5rem' }} />
                  <h4 style={{ fontWeight: 600, color: 'var(--color-forest)', marginBottom: '0.25rem' }}>WhatsApp & Inquiries:</h4>
                  <p style={{ margin: 0, fontSize: '0.85rem' }}>
                    WhatsApp: <strong>+92 300 8472910</strong><br />
                    Phone: +92 42 35789401<br />
                    Email: concierge@dury.pk
                  </p>
                </div>
              </div>
            </div>
          )}
          </>}
        </div>
      </div>
    </div>
  );
};
