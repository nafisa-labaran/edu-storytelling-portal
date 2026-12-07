export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <rect width="48" height="48" rx="12" className="fill-primary" />
      <rect x="11" y="29" width="6" height="8" rx="3" fill="#fff" fillOpacity="0.55" />
      <rect x="21" y="23" width="6" height="14" rx="3" fill="#fff" fillOpacity="0.8" />
      <rect x="31" y="17" width="6" height="20" rx="3" fill="#fff" />
      <circle cx="34" cy="11" r="3.5" fill="#F0B955" />
    </svg>
  );
}

export function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <LogoMark className="size-7" />
      <span className="text-[15px] font-semibold tracking-tight">
        Edu Data <span className="text-primary">Stories</span>
      </span>
    </div>
  );
}
