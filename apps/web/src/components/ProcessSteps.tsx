import { For } from "solid-js";
import { useI18n } from "../i18n";

const PROCESS_STEPS = [
  {
    id: "consult",
    numberKey: "process.steps.consult.number",
    titleKey: "process.steps.consult.title",
    bodyKey: "process.steps.consult.body",
  },
  {
    id: "compose",
    numberKey: "process.steps.compose.number",
    titleKey: "process.steps.compose.title",
    bodyKey: "process.steps.compose.body",
  },
  {
    id: "depart",
    numberKey: "process.steps.depart.number",
    titleKey: "process.steps.depart.title",
    bodyKey: "process.steps.depart.body",
  },
] as const;

export interface ProcessStepsProps {
  readonly sectionClass?: string;
  readonly headingId?: string;
}

export function ProcessSteps(props: ProcessStepsProps) {
  const { t } = useI18n();
  const headingId = () => props.headingId ?? "process-steps-heading";

  return (
    <section
      class={props.sectionClass ? `section ${props.sectionClass}` : "section"}
      aria-labelledby={headingId()}
    >
      <div class="container">
        <div class="editorial-section-head">
          <div>
            <span class="eyebrow">{t("process.eyebrow")}</span>
            <h2 id={headingId()} class="section-heading">
              {t("process.heading")}
            </h2>
          </div>
          <p class="section-lead">{t("process.lead")}</p>
        </div>

        <ol class="process-grid">
          <For each={PROCESS_STEPS}>
            {(step) => (
              <li class="process-step">
                <span class="process-step__number" aria-hidden="true">
                  {t(step.numberKey)}
                </span>
                <h3 class="process-step__title">{t(step.titleKey)}</h3>
                <p class="process-step__body">{t(step.bodyKey)}</p>
              </li>
            )}
          </For>
        </ol>
      </div>
    </section>
  );
}
