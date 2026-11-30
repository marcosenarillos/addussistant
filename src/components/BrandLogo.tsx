interface BrandLogoProps {
  className?: string;
}

export function BrandLogo({ className = 'w-7 h-7' }: BrandLogoProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        width="32"
        height="32"
        rx="7"
        className="fill-[#0A2240] dark:fill-[#1E40AF]"
      />
      <path
        d="M8.5 9.8L16 6.5L23.5 9.8V16.6C23.5 21.3 20.3 24.7 16 26.2C11.7 24.7 8.5 21.3 8.5 16.6V9.8Z"
        stroke="#FFFFFF"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M12 15.8L16 12.6L20 15.8"
        stroke="#FFFFFF"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12 19.4L16 16.2L20 19.4"
        stroke="#FFFFFF"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
