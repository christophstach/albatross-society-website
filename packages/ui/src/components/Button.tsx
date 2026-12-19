import { omit, type ParentProps } from "solid-js";

export type ButtonVariant = "primary" | "secondary" | "ghost-light";

export interface ButtonProps extends ParentProps {
  readonly variant?: ButtonVariant;
  readonly class?: string;
  readonly type?: "button" | "submit" | "reset";
  readonly disabled?: boolean;
  readonly onClick?: (event: MouseEvent) => void;
  readonly "aria-label"?: string;
  readonly "aria-expanded"?: "true" | "false";
  readonly "aria-controls"?: string;
}

export function Button(props: ButtonProps) {
  const rest = omit(props, "variant", "class", "children", "type");
  return (
    <button
      type={props.type ?? "button"}
      class={["btn", `btn--${props.variant ?? "primary"}`, props.class]}
      {...rest}
    >
      {props.children}
    </button>
  );
}
