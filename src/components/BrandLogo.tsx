import { useState } from 'react';

interface BrandLogoProps {
  className?: string;
  alt?: string;
}

const BRAND_LOGO_LIGHT_SRC = '/assets/aistudio/addussistant_logo_light_b9084349.png';
const BRAND_LOGO_DARK_SRC = '/assets/aistudio/addussistant_logo_dark_dad24a7a.png';

export function BrandLogo({ className = 'w-7 h-7', alt = '' }: BrandLogoProps) {
  const [lightError, setLightError] = useState(false);
  const [darkError, setDarkError] = useState(false);
  const sharedClassName = `rounded-md object-contain shrink-0 select-none ${className}`;
  const ariaHidden = alt === '' ? true : undefined;

  return (
    <>
      {lightError ? (
        <span
          aria-hidden={ariaHidden}
          className={`inline-flex dark:hidden items-center justify-center rounded-md bg-[#0A2240] text-white font-display font-bold text-xs shrink-0 select-none ${className}`}
        >
          A
        </span>
      ) : (
        <img
          src={BRAND_LOGO_LIGHT_SRC}
          alt={alt}
          aria-hidden={ariaHidden}
          referrerPolicy="no-referrer"
          onError={() => setLightError(true)}
          className={`${sharedClassName} dark:hidden`}
        />
      )}

      {darkError ? (
        <span
          aria-hidden={ariaHidden}
          className={`hidden dark:inline-flex items-center justify-center rounded-md bg-[#1E40AF] text-white font-display font-bold text-xs shrink-0 select-none ${className}`}
        >
          A
        </span>
      ) : (
        <img
          src={BRAND_LOGO_DARK_SRC}
          alt={alt}
          aria-hidden={ariaHidden}
          referrerPolicy="no-referrer"
          onError={() => setDarkError(true)}
          className={`${sharedClassName} hidden dark:block`}
        />
      )}
    </>
  );
}
