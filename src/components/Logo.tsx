export function LogoIcon({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M 50 8 A 42 42 0 1 0 88 58" stroke="#2F4A3A" strokeWidth="9" strokeLinecap="round"/>
      <rect x="34" y="28" width="32" height="8" rx="4" fill="#2F4A3A"/>
      <rect x="46" y="32" width="8" height="34" rx="4" fill="#2F4A3A"/>
      <circle cx="68" cy="68" r="7" fill="#B86B4A"/>
    </svg>
  )
}
