interface BrandMarkProps {
  inverted?: boolean;
  compact?: boolean;
}

export function BrandMark({ inverted = false, compact = false }: BrandMarkProps) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        width={compact ? 26 : 30}
        height={compact ? 26 : 30}
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="1"
          y="1"
          width="30"
          height="30"
          rx="6"
          fill={inverted ? '#37691A' : '#114525'}
          stroke={inverted ? '#FF980E' : '#37691A'}
          strokeWidth="1.5"
        />
        <path
          d="M16 7.5v17M7.5 16h17"
          stroke="#FFFFFF"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M10.5 21.5c2.2-3.8 5.2-6.2 11-7.5"
          stroke="#FF980E"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
      <span
        className={`font-display font-bold tracking-tight leading-none ${
          compact ? 'text-base' : 'text-lg'
        } ${inverted ? 'text-white' : 'text-[#114525]'}`}
      >
        FISIO CARE PET
      </span>
    </span>
  );
}
