import React, { useState, useEffect, useRef } from 'react';
import { ShieldCheck, Lock, Delete, X, Sparkles, CheckCircle2 } from 'lucide-react';
import { verifyManagerPin, setManagerAuthenticated } from '../../lib/storage';

interface ManagerPinModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  targetFeatureName?: string;
}

export const ManagerPinModal: React.FC<ManagerPinModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  targetFeatureName = 'POS Terminal & Clothing Manager',
}) => {
  const [pin, setPin] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isShaking, setIsShaking] = useState(false);
  const [rememberSession, setRememberSession] = useState(true);
  const [isSuccessAnim, setIsSuccessAnim] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const validateAndSubmit = (pinToTest: string) => {
    if (verifyManagerPin(pinToTest)) {
      setIsSuccessAnim(true);
      setErrorMsg('');
      setManagerAuthenticated(true, 'Showroom Manager');
      setTimeout(() => {
        setPin('');
        setIsSuccessAnim(false);
        onSuccess();
        onClose();
      }, 550);
    } else {
      setIsShaking(true);
      setErrorMsg('Incorrect PIN. Please use demo PIN 1234');
      setTimeout(() => {
        setIsShaking(false);
        setPin('');
      }, 600);
    }
  };

  const handleSubmitPin = () => {
    if (!pin) {
      setErrorMsg('Please enter the 4-digit manager PIN');
      return;
    }
    validateAndSubmit(pin);
  };

  const handleClear = () => {
    setPin('');
    setErrorMsg('');
  };

  const handleBackspace = () => {
    setPin((prev) => prev.slice(0, -1));
    setErrorMsg('');
  };

  const handleKeypadPress = (digit: string) => {
    if (pin.length < 4) {
      const nextPin = pin + digit;
      setPin(nextPin);
      setErrorMsg('');
      if (nextPin.length === 4) {
        validateAndSubmit(nextPin);
      }
    }
  };

  // Focus input when modal opens
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // Handle keypresses directly on window when modal is open
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }

      if (e.key === 'Backspace') {
        setPin((prev) => prev.slice(0, -1));
        setErrorMsg('');
        return;
      }

      if (e.key === 'Enter') {
        handleSubmitPin();
        return;
      }

      if (/^[0-9]$/.test(e.key)) {
        if (pin.length < 4) {
          const nextPin = pin + e.key;
          setPin(nextPin);
          setErrorMsg('');
          if (nextPin.length === 4) {
            validateAndSubmit(nextPin);
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, pin]);

  const handleQuickDemoUnlock = () => {
    setPin('1234');
    validateAndSubmit('1234');
  };

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onClose} style={{ zIndex: 1200 }}>
      <div
        className="animate-slide-up"
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: 'var(--color-ivory)',
          borderRadius: '8px',
          border: '1px solid var(--border-champagne)',
          boxShadow: '0 20px 50px rgba(27, 43, 35, 0.28), 0 0 30px rgba(180, 154, 112, 0.15)',
          maxWidth: '420px',
          width: '100%',
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        {/* Header bar with gold emblem */}
        <div
          style={{
            backgroundColor: 'var(--color-forest)',
            color: 'var(--color-ivory)',
            padding: '1.5rem 1.5rem 1.25rem',
            textAlign: 'center',
            position: 'relative',
            borderBottom: '2px solid var(--color-champagne)',
          }}
        >
          <button
            onClick={onClose}
            aria-label="Close modal"
            style={{
              position: 'absolute',
              top: '1rem',
              right: '1rem',
              color: 'rgba(245, 240, 232, 0.7)',
              padding: '0.4rem',
            }}
          >
            <X size={20} />
          </button>

          <div
            style={{
              width: '52px',
              height: '52px',
              borderRadius: '50%',
              backgroundColor: 'rgba(180, 154, 112, 0.18)',
              border: '1px solid var(--color-champagne)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 0.85rem',
              color: 'var(--color-champagne-light)',
            }}
          >
            {isSuccessAnim ? <CheckCircle2 size={26} color="#98c199" /> : <Lock size={24} />}
          </div>

          <h3
            style={{
              color: 'var(--color-ivory)',
              fontSize: '1.45rem',
              marginBottom: '0.25rem',
              fontFamily: 'var(--font-heading)',
              letterSpacing: '0.02em',
            }}
          >
            Staff & Manager Access
          </h3>
          <p style={{ fontSize: '0.82rem', color: 'rgba(245, 240, 232, 0.8)' }}>
            Showroom authentication required for <strong>{targetFeatureName}</strong>
          </p>
        </div>

        {/* Content body */}
        <div style={{ padding: '1.75rem 1.5rem' }}>
          {/* Hidden text input for hardware keyboards */}
          <input
            ref={inputRef}
            type="password"
            maxLength={4}
            value={pin}
            onChange={(e) => {
              const val = e.target.value.replace(/\D/g, '').slice(0, 4);
              setPin(val);
              if (val.length === 4) validateAndSubmit(val);
            }}
            style={{
              position: 'absolute',
              opacity: 0,
              pointerEvents: 'none',
              width: '1px',
              height: '1px',
            }}
            aria-hidden="true"
          />

          {/* PIN Digits Display */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              gap: '1rem',
              marginBottom: '1.25rem',
              animation: isShaking ? 'shake 0.45s ease-in-out' : 'none',
            }}
          >
            {[0, 1, 2, 3].map((index) => {
              const filled = pin.length > index;
              return (
                <div
                  key={index}
                  style={{
                    width: '48px',
                    height: '54px',
                    borderRadius: '6px',
                    border: filled
                      ? '2px solid var(--color-forest)'
                      : index === pin.length
                      ? '2px solid var(--color-champagne)'
                      : '1px solid var(--border-subtle)',
                    backgroundColor: filled
                      ? 'rgba(38, 61, 50, 0.06)'
                      : index === pin.length
                      ? 'rgba(180, 154, 112, 0.08)'
                      : '#FFFFFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.8rem',
                    color: 'var(--color-forest)',
                    boxShadow: index === pin.length ? '0 0 10px rgba(180, 154, 112, 0.25)' : 'none',
                    transition: 'all 160ms ease',
                  }}
                >
                  {filled ? '●' : ''}
                </div>
              );
            })}
          </div>

          {/* Error / Success Feedback message */}
          {errorMsg ? (
            <div
              style={{
                fontSize: '0.8rem',
                color: '#a13b3b',
                textAlign: 'center',
                marginBottom: '1rem',
                fontWeight: 500,
              }}
            >
              {errorMsg}
            </div>
          ) : isSuccessAnim ? (
            <div
              style={{
                fontSize: '0.82rem',
                color: 'var(--color-forest)',
                textAlign: 'center',
                marginBottom: '1rem',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.35rem',
              }}
            >
              <CheckCircle2 size={15} />
              <span>Access granted. Opening atelier panel...</span>
            </div>
          ) : (
            <div
              style={{
                fontSize: '0.78rem',
                color: 'var(--color-muted-text)',
                textAlign: 'center',
                marginBottom: '1rem',
              }}
            >
              Type PIN on keyboard or tap numeric keypad below
            </div>
          )}

          {/* On-screen Keypad */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '0.65rem',
              maxWidth: '280px',
              margin: '0 auto 1.25rem',
            }}
          >
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => handleKeypadPress(digit)}
                style={{
                  height: '48px',
                  backgroundColor: '#FFFFFF',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '6px',
                  fontSize: '1.25rem',
                  fontWeight: 600,
                  color: 'var(--color-forest)',
                  boxShadow: '0 2px 4px rgba(36, 35, 33, 0.04)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 120ms ease',
                }}
                onMouseDown={(e) => (e.currentTarget.style.transform = 'scale(0.96)')}
                onMouseUp={(e) => (e.currentTarget.style.transform = 'scale(1)')}
              >
                {digit}
              </button>
            ))}

            {/* Row 4: Clear, 0, Backspace */}
            <button
              type="button"
              onClick={handleClear}
              style={{
                height: '48px',
                backgroundColor: 'rgba(36, 35, 33, 0.04)',
                border: '1px solid var(--border-subtle)',
                borderRadius: '6px',
                fontSize: '0.78rem',
                fontWeight: 600,
                color: 'var(--color-charcoal)',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
              }}
            >
              Clear
            </button>

            <button
              type="button"
              onClick={() => handleKeypadPress('0')}
              style={{
                height: '48px',
                backgroundColor: '#FFFFFF',
                border: '1px solid var(--border-subtle)',
                borderRadius: '6px',
                fontSize: '1.25rem',
                fontWeight: 600,
                color: 'var(--color-forest)',
                boxShadow: '0 2px 4px rgba(36, 35, 33, 0.04)',
              }}
              onMouseDown={(e) => (e.currentTarget.style.transform = 'scale(0.96)')}
              onMouseUp={(e) => (e.currentTarget.style.transform = 'scale(1)')}
            >
              0
            </button>

            <button
              type="button"
              onClick={handleBackspace}
              aria-label="Backspace"
              style={{
                height: '48px',
                backgroundColor: 'rgba(36, 35, 33, 0.04)',
                border: '1px solid var(--border-subtle)',
                borderRadius: '6px',
                color: 'var(--color-charcoal)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Delete size={18} />
            </button>
          </div>

          {/* Remember session checkbox */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              fontSize: '0.8rem',
              color: 'var(--color-charcoal)',
              marginBottom: '1.25rem',
            }}
          >
            <input
              type="checkbox"
              id="remember-session"
              checked={rememberSession}
              onChange={(e) => setRememberSession(e.target.checked)}
              style={{ accentColor: 'var(--color-forest)', cursor: 'pointer' }}
            />
            <label htmlFor="remember-session" style={{ cursor: 'pointer' }}>
              Keep manager session unlocked during this visit
            </label>
          </div>

          {/* Quick Demo Helper */}
          <div
            style={{
              backgroundColor: 'rgba(180, 154, 112, 0.12)',
              border: '1px dashed var(--color-champagne)',
              borderRadius: '6px',
              padding: '0.75rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.5rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', color: 'var(--color-forest)' }}>
              <ShieldCheck size={16} color="var(--color-champagne)" />
              <span>Demo Staff PIN: <strong>1234</strong></span>
            </div>
            <button
              type="button"
              onClick={handleQuickDemoUnlock}
              style={{
                backgroundColor: 'var(--color-forest)',
                color: 'var(--color-ivory)',
                padding: '0.35rem 0.75rem',
                borderRadius: '4px',
                fontSize: '0.74rem',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '0.3rem',
              }}
            >
              <Sparkles size={12} />
              <span>One-Click Unlock</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
