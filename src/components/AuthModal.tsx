import React, { useState } from 'react';
import { UserSession } from '../types/store';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogin: (session: UserSession) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onLogin }) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter your name.');
      return;
    }
    const cleanPhone = phone.replace(/[\s-]/g, '');
    if (!/^01[3-9]\d{8}$/.test(cleanPhone)) {
      setError('Enter a valid 11-digit Bangladeshi mobile number (01xxxxxxxxx).');
      return;
    }
    onLogin({ name: name.trim(), phone: cleanPhone });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-sm bg-white dark:bg-[#141417] rounded-lg border border-[#E4E4E7] dark:border-[#27272A] shadow-[0_20px_50px_rgba(0,0,0,0.22)] p-6 space-y-4">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close login modal"
          className="absolute right-4 top-4 w-9 h-9 rounded-lg text-[#52525B] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white hover:bg-[#FAF8F9] dark:hover:bg-[#09090B] flex items-center justify-center transition-all active:scale-[0.98] cursor-pointer"
        >
          <i className="fa-solid fa-xmark text-base" aria-hidden="true" />
        </button>

        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-[#0D0D0D] dark:bg-white text-white dark:text-[#09090B] flex items-center justify-center">
            <i className="fa-solid fa-bag-shopping text-sm" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-extrabold tracking-tight text-[#111111] dark:text-white">Sign in to AmarMart</h2>
            <p className="text-[11px] text-[#52525B] dark:text-[#A1A1AA]">Quick Bangladeshi mobile sign-in</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-bold text-[#111111] dark:text-white mb-1">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Nafis Rahman"
              className="w-full min-h-[42px] px-3.5 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] bg-[#FAF8F9] dark:bg-[#09090B] text-[#111111] dark:text-white placeholder:text-[#52525B]/60 dark:placeholder:text-[#A1A1AA]/60 text-sm focus:outline-none focus:border-[#0D0D0D] dark:focus:border-[#F43F5E]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#111111] dark:text-white mb-1">Mobile Number</label>
            <input
              type="tel"
              maxLength={11}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="01XXXXXXXXX"
              className="w-full min-h-[42px] px-3.5 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] bg-[#FAF8F9] dark:bg-[#09090B] text-[#111111] dark:text-white placeholder:text-[#52525B]/60 dark:placeholder:text-[#A1A1AA]/60 text-sm font-mono-num focus:outline-none focus:border-[#0D0D0D] dark:focus:border-[#F43F5E]"
            />
          </div>

          {error && <p className="text-xs font-semibold text-[#BE185D] dark:text-[#F43F5E]">{error}</p>}

          <button
            type="submit"
            className="w-full min-h-[44px] py-2.5 rounded-lg bg-[#0D0D0D] hover:bg-[#9D174D] dark:bg-white dark:text-[#09090B] dark:hover:bg-[#F43F5E] dark:hover:text-white text-white text-xs font-bold uppercase tracking-wider transition-all active:scale-[0.98] cursor-pointer"
          >
            Continue to AmarMart
          </button>
        </form>
      </div>
    </div>
  );
};
