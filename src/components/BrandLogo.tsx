interface BrandLogoProps {
  className?: string;
  alt?: string;
}

export const BRAND_LOGO_LIGHT_SRC = '/assets/aistudio/addussistant_logo_light_b9084349.png';
export const BRAND_LOGO_DARK_SRC = '/assets/aistudio/addussistant_logo_dark_dad24a7a.png';

export function BrandLogo({ className = 'w-7 h-7', alt = '' }: BrandLogoProps) {
  const sharedClassName = `rounded-md object-contain shrink-0 select-none ${className}`;
  const ariaHidden = alt === '' ? true : undefined;

  return (
    <>
      <img
        src={BRAND_LOGO_LIGHT_SRC}
        alt={alt}
        aria-hidden={ariaHidden}
        referrerPolicy="no-referrer"
        className={`${sharedClassName} dark:hidden`}
      />
      <img
        src={BRAND_LOGO_DARK_SRC}
        alt={alt}
        aria-hidden={ariaHidden}
        referrerPolicy="no-referrer"
        className={`${sharedClassName} hidden dark:block`}
      />
    </>
  );
}
