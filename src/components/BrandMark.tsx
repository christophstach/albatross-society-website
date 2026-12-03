export interface BrandMarkProps {
  class?: string;
  ariaLabel?: string;
}

export function BrandMark(props: BrandMarkProps) {
  return (
    <span class={props.class ? `brand-mark ${props.class}` : "brand-mark"}>
      <svg
        viewBox="0 0 36 36"
        width="32"
        height="32"
        role={props.ariaLabel ? "img" : undefined}
        aria-label={props.ariaLabel}
        aria-hidden={props.ariaLabel ? undefined : "true"}
      >
        <rect
          x="1"
          y="1"
          width="34"
          height="34"
          rx="2"
          fill="var(--color-surface-dark)"
          stroke="currentColor"
          stroke-width="1"
        />
        <rect
          x="3.75"
          y="3.75"
          width="28.5"
          height="28.5"
          rx="1"
          fill="none"
          stroke="currentColor"
          stroke-opacity="0.45"
          stroke-width="0.6"
        />
        <text
          x="18"
          y="22.5"
          text-anchor="middle"
          fill="currentColor"
          font-family="var(--font-heading)"
          font-size="14.5"
          font-weight="500"
          letter-spacing="1.2"
        >
          AS
        </text>
      </svg>
    </span>
  );
}
