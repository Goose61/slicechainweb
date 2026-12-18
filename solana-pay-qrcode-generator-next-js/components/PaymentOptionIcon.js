import { useState } from 'react';
import { resolveOptionLogoUrl } from '../lib/chainLogos';

export default function PaymentOptionIcon({ option, size = 32, className = '' }) {
  const [failed, setFailed] = useState(false);
  const url = resolveOptionLogoUrl(option);
  const px = `${size}px`;

  if (!url || failed) {
    return (
      <div
        className={`rounded-full bg-slate-600 flex items-center justify-center flex-shrink-0 text-base text-slate-200 ${className}`}
        style={{ width: px, height: px, fontSize: size > 28 ? '1.1rem' : '0.95rem' }}
        aria-hidden="true"
      >
        {option?.icon || option?.symbol?.[0] || '⛓'}
      </div>
    );
  }

  return (
    <img
      src={url}
      alt=""
      width={size}
      height={size}
      className={`rounded-full object-contain flex-shrink-0 bg-slate-700 ${className}`}
      onError={() => setFailed(true)}
    />
  );
}
