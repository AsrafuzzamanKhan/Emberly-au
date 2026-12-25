// Emberly mark: a zari-gold ember on bottle green. Source files live in public/brand/.
export function BrandMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={className}>
      <rect width="32" height="32" rx="7" fill="#0E4D3A" />
      <path d="M16 4.5C16.6 9.2 23.5 12 23.5 19.2a7.5 7.5 0 0 1-15 0c0-3.6 2-6 3.6-8.4.5 2 1.4 3.6 2.9 4.2-.6-3.8.1-7.5 1-10.5Z" fill="#C49A3C" />
      <path d="M16 15.4c1.6 1.9 3.2 3.2 3.2 5.2a3.2 3.2 0 0 1-6.4 0c0-2 1.6-3.3 3.2-5.2Z" fill="#0E4D3A" />
    </svg>
  );
}
