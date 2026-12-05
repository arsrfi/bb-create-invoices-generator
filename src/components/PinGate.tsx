import React, { useEffect, useState } from 'react';
import { Delete, ShieldCheck } from 'lucide-react';

interface PinGateProps {
  onUnlock: () => void;
}

const VALID_PIN = '1210';

export const PinGate: React.FC<PinGateProps> = ({ onUnlock }) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);

  const handleDigit = (digit: string) => {
    if (pin.length >= 4) return;
    const next = pin + digit;
    setPin(next);
    setError(false);

    if (next.length === 4) {
      if (next === VALID_PIN) {
        onUnlock();
      } else {
        setError(true);
        setTimeout(() => {
          setPin('');
        }, 450);
      }
    }
  };

  const handleBackspace = () => {
    setPin((prev) => prev.slice(0, -1));
    setError(false);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div className="flex min-h-screen flex-col justify-between bg-gradient-to-br from-emerald-900 via-teal-800 to-slate-900 px-4 py-8 text-white">
      <div />

      <div className="mx-auto w-full max-w-sm rounded-3xl border border-white/15 bg-white/10 p-7 shadow-2xl backdrop-blur-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-4 flex items-center justify-center rounded-2xl bg-white px-5 py-3 shadow-md">
            <img
              src="/logo-bigbird.png"
              alt="Bigbird"
              className="h-9 w-auto object-contain"
            />
          </div>
          <h1 className="text-xl font-bold tracking-tight">
            Akses Terkunci
          </h1>
          <p className="mt-1 text-xs text-emerald-100/80">
            Masukkan 4 digit kode PIN untuk membuka Editor Kuitansi Bigbird
          </p>
        </div>

        {/* 4 PIN Indicator Dots */}
        <div className="mb-5 flex justify-center gap-4">
          {[0, 1, 2, 3].map((idx) => {
            const filled = idx < pin.length;
            return (
              <div
                key={idx}
                className={`flex h-12 w-12 items-center justify-center rounded-xl border text-xl font-bold transition-all ${
                  error
                    ? 'border-red-400 bg-red-500/20 text-red-200'
                    : filled
                    ? 'border-emerald-300 bg-emerald-400/25 text-white shadow-sm'
                    : 'border-white/20 bg-white/5 text-white/40'
                }`}
              >
                {filled ? '•' : ''}
              </div>
            );
          })}
        </div>

        {/* Error Message */}
        <div className="mb-4 h-5 text-center text-xs font-medium text-red-300">
          {error ? 'PIN tidak sesuai, silakan coba lagi.' : ''}
        </div>

        {/* Numeric Keypad */}
        <div className="grid grid-cols-3 gap-2.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => handleDigit(num)}
              className="cursor-pointer rounded-xl border border-white/10 bg-white/10 py-3.5 text-lg font-semibold text-white transition hover:bg-white/20 active:scale-95"
            >
              {num}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setPin('');
              setError(false);
            }}
            className="cursor-pointer rounded-xl border border-white/10 bg-white/5 py-3.5 text-xs font-semibold text-emerald-100/80 transition hover:bg-white/15 active:scale-95"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="cursor-pointer rounded-xl border border-white/10 bg-white/10 py-3.5 text-lg font-semibold text-white transition hover:bg-white/20 active:scale-95"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Hapus digit"
            className="flex cursor-pointer items-center justify-center rounded-xl border border-white/10 bg-white/5 py-3.5 text-emerald-100 transition hover:bg-white/15 active:scale-95"
          >
            <Delete className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-emerald-100/60">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>Bisa diketik langsung dari keyboard atau tombol layar</span>
        </div>
      </div>

      {/* Footer Copyright on Lock Screen */}
      <footer className="text-center text-xs text-emerald-100/70">
        &copy; {new Date().getFullYear()} <span className="font-semibold text-white">AcaMedia</span>. All rights reserved.
      </footer>
    </div>
  );
};

