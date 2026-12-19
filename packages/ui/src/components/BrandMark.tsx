export interface BrandMarkProps {
  class?: string;
  ariaLabel?: string;
}

export function BrandMark(props: BrandMarkProps) {
  return (
    <span class={props.class ? `brand-mark ${props.class}` : "brand-mark"}>
      <svg
        viewBox="0 0 40 24"
        width="30"
        height="18"
        fill="none"
        role={props.ariaLabel ? "img" : undefined}
        aria-label={props.ariaLabel}
        aria-hidden={props.ariaLabel ? undefined : "true"}
      >
        {/* Minimalist soaring albatross wing contour over horizon line */}
        <path
          d="M2.5 14.5C8.5 7.5 15.2 6.5 20 12.2C24.8 6.5 31.5 7.5 37.5 14.5"
          stroke="currentColor"
          stroke-width="1.35"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
        <line
          x1="8"
          y1="18.5"
          x2="32"
          y2="18.5"
          stroke="currentColor"
          stroke-opacity="0.45"
          stroke-width="1"
        />
      </svg>
    </span>
  );
}
