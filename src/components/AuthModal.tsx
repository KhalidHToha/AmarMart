import React, { useState } from 'react';
import { useStore } from '../context/StoreContext';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Called after a successful login or registration. */
  onLogin?: () => void;
}

type Mode = 'login' | 'register';

const BD_PHONE = /^01[3-9][0-9]{8}$/;

const fieldLabel = 'block text-xs font-bold text-[#111111] dark:text-white mb-1';
const fieldInput =
  'w-full min-h-[42px] px-3.5 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] bg-[#FAF8F9] dark:bg-[#09090B] text-[#111111] dark:text-white placeholder:text-[#52525B]/60 dark:placeholder:text-[#A1A1AA]/60 text-sm focus:outline-none focus:border-[#111827] dark:focus:border-[#F43F5E]';

/**
 * Customer login and registration. Guests can ignore this entirely: checkout works without an account.
 */
export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onLogin }) => {
  const { loginCustomerAccount, registerCustomerAccount } = useStore();
  const [mode, setMode] = useState<Mode>('login');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const reset = () => {
    setError('');
    setPassword('');
    setConfirm('');
  };

  const switchMode = (next: Mode) => {
    setMode(next);
    reset();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const cleanPhone = phone.replace(/[\s-]/g, '');
    if (!BD_PHONE.test(cleanPhone)) {
      setError('Enter a valid 11-digit Bangladeshi mobile number (01xxxxxxxxx).');
      return;
    }
    if (mode === 'register') {
      if (name.trim().length < 2) {
        setError('Please enter your full name.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
      if (password !== confirm) {
        setError('The two passwords do not match.');
        return;
      }
      if (email.trim() && !/^\S+@\S+\.\S+$/.test(email.trim())) {
        setError('Enter a valid email address, or leave it blank.');
        return;
      }
    } else if (!password) {
      setError('Enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'register') {
        await registerCustomerAccount({ name, phone: cleanPhone, email, password });
      } else {
        await loginCustomerAccount(cleanPhone, password);
      }
      onLogin?.();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div onClick={onClose} className="fixed inset-0 bg-black/60 backdrop-blur-[2px]" aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={mode === 'login' ? 'Log in' : 'Create account'}
        className="relative z-10 w-full max-w-sm bg-white dark:bg-[#141417] rounded-lg border border-[#E4E4E7] dark:border-[#27272A] shadow-[0_20px_50px_rgba(0,0,0,0.22)] p-6 space-y-4 max-h-[92vh] overflow-y-auto"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 w-9 h-9 rounded-lg text-[#52525B] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white hover:bg-[#FAF8F9] dark:hover:bg-[#09090B] flex items-center justify-center cursor-pointer"
        >
          <i className="fa-solid fa-xmark text-base" aria-hidden="true" />
        </button>

        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-[#111827] text-white flex items-center justify-center">
            <i className="fa-solid fa-user text-sm" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-extrabold tracking-tight text-[#111111] dark:text-white">
              {mode === 'login' ? 'Log in to AmarMart' : 'Create your account'}
            </h2>
            <p className="text-[11px] text-[#52525B] dark:text-[#A1A1AA]">
              {mode === 'login' ? 'Track orders, save your details, and check out faster.' : 'Takes less than a minute.'}
            </p>
          </div>
        </div>

        <div role="tablist" className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#FAF8F9] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A]">
          {(['login', 'register'] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              onClick={() => switchMode(m)}
              className={`py-2 rounded-md text-xs font-bold cursor-pointer transition-colors ${
                mode === m
                  ? 'bg-white dark:bg-[#27272A] text-[#111111] dark:text-white shadow-2xs'
                  : 'text-[#52525B] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white'
              }`}
            >
              {m === 'login' ? 'Log in' : 'Register'}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'register' && (
            <div>
              <label htmlFor="auth-name" className={fieldLabel}>Full name</label>
              <input id="auth-name" type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Nafis Rahman" className={fieldInput} autoComplete="name" />
            </div>
          )}

          <div>
            <label htmlFor="auth-phone" className={fieldLabel}>Mobile number</label>
            <input id="auth-phone" type="tel" inputMode="numeric" maxLength={14} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01XXXXXXXXX" className={`${fieldInput} font-mono-num`} autoComplete="tel" />
          </div>

          {mode === 'register' && (
            <div>
              <label htmlFor="auth-email" className={fieldLabel}>Email <span className="font-normal text-[#52525B] dark:text-[#A1A1AA]">(optional)</span></label>
              <input id="auth-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className={fieldInput} autoComplete="email" />
            </div>
          )}

          <div>
            <label htmlFor="auth-password" className={fieldLabel}>Password</label>
            <input id="auth-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} className={fieldInput} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
          </div>

          {mode === 'register' && (
            <div>
              <label htmlFor="auth-confirm" className={fieldLabel}>Confirm password</label>
              <input id="auth-confirm" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={fieldInput} autoComplete="new-password" />
            </div>
          )}

          {error && (
            <p role="alert" className="text-xs font-semibold text-[#E11D48] bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[44px] py-2.5 rounded-lg bg-[#E11D48] hover:bg-[#BE123C] disabled:opacity-60 text-white text-xs font-bold uppercase tracking-wider transition-all active:scale-[0.98] cursor-pointer"
          >
            {submitting ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create account'}
          </button>
        </form>

        <p className="text-[11px] text-center text-[#52525B] dark:text-[#A1A1AA]">
          No account needed to shop. You can always check out as a guest.
        </p>
      </div>
    </div>
  );
};
