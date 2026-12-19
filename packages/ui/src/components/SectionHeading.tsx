import { Show } from "solid-js";

export interface SectionHeadingProps {
  readonly id?: string;
  readonly eyebrow?: string;
  readonly heading: string;
  readonly lead?: string;
  readonly showOrnament?: boolean;
}

export function SectionHeading(props: SectionHeadingProps) {
  return (
    <>
      <Show when={props.eyebrow}>{(eyebrow) => <span class="eyebrow">{eyebrow()}</span>}</Show>
      <h2 id={props.id} class="section-heading">
        {props.heading}
      </h2>
      <Show when={props.lead}>{(lead) => <p class="section-lead">{lead()}</p>}</Show>
      <Show when={props.showOrnament}>
        <hr class="divider-ornament" aria-hidden="true" />
      </Show>
    </>
  );
}
