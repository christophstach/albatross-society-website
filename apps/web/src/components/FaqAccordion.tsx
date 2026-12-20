import { isServer } from "@solidjs/web";
import { For, createEffect, createSignal } from "solid-js";
import { useI18n } from "../i18n";

const FAQ_ITEMS = [
  {
    id: "handicap",
    questionKey: "faq.items.handicap.q",
    answerKey: "faq.items.handicap.a",
  },
  {
    id: "clubs",
    questionKey: "faq.items.clubs.q",
    answerKey: "faq.items.clubs.a",
  },
  {
    id: "companions",
    questionKey: "faq.items.companions.q",
    answerKey: "faq.items.companions.a",
  },
  {
    id: "seasons",
    questionKey: "faq.items.seasons.q",
    answerKey: "faq.items.seasons.a",
  },
  {
    id: "booking",
    questionKey: "faq.items.booking.q",
    answerKey: "faq.items.booking.a",
  },
] as const;

export interface FaqAccordionProps {
  readonly idPrefix?: string;
}

export function FaqAccordion(props: FaqAccordionProps) {
  const { t } = useI18n();
  const [openId, setOpenId] = createSignal<string | null>(FAQ_ITEMS[0].id);

  createEffect(
    () => !isServer,
    (isClient) => {
      if (!isClient || typeof window === "undefined") {
        return;
      }
      const paramFaq = new URLSearchParams(window.location.search).get("faq");
      if (paramFaq && FAQ_ITEMS.some((item) => item.id === paramFaq)) {
        setOpenId(paramFaq);
      }
    },
  );

  const syncFaqToUrl = (nextId: string | null) => {
    if (isServer || typeof window === "undefined") {
      return;
    }
    try {
      const url = new URL(window.location.href);
      if (nextId && nextId !== FAQ_ITEMS[0].id) {
        url.searchParams.set("faq", nextId);
      } else {
        url.searchParams.delete("faq");
      }
      window.history.replaceState(
        window.history.state,
        "",
        `${url.pathname}${url.search}${url.hash}`,
      );
    } catch {
      // Ignore history restrictions in non-standard environments.
    }
  };

  const toggleItem = (id: string) => {
    const next = openId() === id ? null : id;
    setOpenId(next);
    syncFaqToUrl(next);
  };

  const prefix = () => props.idPrefix ?? "faq";

  return (
    <div class="faq-list">
      <For each={FAQ_ITEMS}>
        {(item) => {
          const isOpen = () => openId() === item.id;
          const triggerId = () => `${prefix()}-trigger-${item.id}`;
          const panelId = () => `${prefix()}-panel-${item.id}`;

          return (
            <div class="faq-item">
              <h3 style={{ margin: "0" }}>
                <button
                  id={triggerId()}
                  type="button"
                  class="faq-item__trigger"
                  aria-expanded={isOpen() ? "true" : "false"}
                  aria-controls={panelId()}
                  onClick={() => toggleItem(item.id)}
                >
                  <span>{t(item.questionKey)}</span>
                  <span class="faq-item__icon" aria-hidden="true">
                    <svg
                      viewBox="0 0 24 24"
                      width="18"
                      height="18"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="1.75"
                      stroke-linecap="round"
                    >
                      <line x1="12" y1="5" x2="12" y2="19" />
                      <line x1="5" y1="12" x2="19" y2="12" />
                    </svg>
                  </span>
                </button>
              </h3>

              <section
                id={panelId()}
                class="faq-item__panel"
                aria-labelledby={triggerId()}
                hidden={!isOpen()}
              >
                <p class="faq-item__body">{t(item.answerKey)}</p>
              </section>
            </div>
          );
        }}
      </For>
    </div>
  );
}
