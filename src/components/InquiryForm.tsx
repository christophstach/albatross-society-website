import { useInRouter, useLocation } from "@solidjs/router";
import { isServer } from "@solidjs/web";
import { For, Show, createEffect, createMemo, createSignal } from "solid-js";
import { getLocalizedText, getPublishedJourneys, type Journey } from "../content/journeys";
import { useI18n } from "../i18n";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BESPOKE_JOURNEY_VALUE = "bespoke";

export interface InquiryFormProps {
  readonly idPrefix?: string;
  readonly initialJourney?: string;
}

function resolveJourneySelection(
  candidate: string | undefined,
  validSlugs: readonly string[],
): string {
  if (candidate === BESPOKE_JOURNEY_VALUE) {
    return BESPOKE_JOURNEY_VALUE;
  }
  if (candidate && validSlugs.includes(candidate)) {
    return candidate;
  }
  return validSlugs[0] ?? BESPOKE_JOURNEY_VALUE;
}

export function InquiryForm(props: InquiryFormProps) {
  const { locale, t } = useI18n();
  const inRouter = useInRouter();
  const location = inRouter ? useLocation() : undefined;

  const [publishedJourneys, setPublishedJourneys] =
    createSignal<readonly Journey[]>(getPublishedJourneys());

  createEffect(
    () => (isServer ? null : true),
    (ready) => {
      if (!ready || typeof window === "undefined" || typeof fetch !== "function") {
        return;
      }

      const controller = new AbortController();
      void (async () => {
        try {
          const response = await fetch("/api/journeys", {
            headers: { Accept: "application/json" },
            signal: controller.signal,
          });
          if (!response.ok || controller.signal.aborted) {
            return;
          }
          const payload = (await response.json()) as { journeys?: Journey[] };
          if (Array.isArray(payload.journeys) && payload.journeys.length > 0) {
            const livePublished = payload.journeys.filter((item) => item.status === "published");
            if (livePublished.length > 0) {
              setPublishedJourneys(livePublished);
            }
          }
        } catch {
          // Keep static fallback journeys when offline or in tests.
        }
      })();

      return () => {
        controller.abort();
      };
    },
  );

  const publishedSlugs = createMemo(() => publishedJourneys().map((item) => item.slug));

  const queryJourney = createMemo(() => {
    if (!location) {
      return undefined;
    }
    const params = new URLSearchParams(location.search);
    return params.get("journey") ?? undefined;
  });

  const defaultJourney = createMemo(() =>
    resolveJourneySelection(props.initialJourney ?? queryJourney(), publishedSlugs()),
  );

  const [name, setName] = createSignal("");
  const [email, setEmail] = createSignal("");
  const [selectedJourney, setSelectedJourney] = createSignal<string | undefined>(undefined);
  const [season, setSeason] = createSignal("spring");
  const [party, setParty] = createSignal("couple");
  const [interest, setInterest] = createSignal("golf-and-culture");
  const [message, setMessage] = createSignal("");

  const [nameError, setNameError] = createSignal(false);
  const [emailError, setEmailError] = createSignal(false);
  const [submitting, setSubmitting] = createSignal(false);
  const [submitError, setSubmitError] = createSignal<string | null>(null);
  const [submitted, setSubmitted] = createSignal(false);

  const journey = createMemo(() => selectedJourney() ?? defaultJourney());

  const fieldId = (field: string) => `${props.idPrefix ?? "inquiry"}-${field}`;

  const handleNameInput = (value: string) => {
    setName(value);
    setSubmitError(null);
    if (nameError() && value.trim().length > 0) {
      setNameError(false);
    }
  };

  const handleEmailInput = (value: string) => {
    setEmail(value);
    setSubmitError(null);
    if (emailError() && EMAIL_PATTERN.test(value.trim())) {
      setEmailError(false);
    }
  };

  const handleSubmit = async (event: SubmitEvent) => {
    event.preventDefault();

    if (submitting()) {
      return;
    }

    const trimmedName = name().trim();
    const trimmedEmail = email().trim();
    const isNameInvalid = trimmedName.length === 0;
    const isEmailInvalid = !EMAIL_PATTERN.test(trimmedEmail);

    setNameError(isNameInvalid);
    setEmailError(isEmailInvalid);
    setSubmitError(null);

    if (isNameInvalid || isEmailInvalid) {
      return;
    }

    const activeJourney = journey();
    const journeySlug = activeJourney === BESPOKE_JOURNEY_VALUE ? null : activeJourney;

    setSubmitting(true);

    try {
      const response = await fetch("/api/inquiries", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          name: trimmedName,
          email: trimmedEmail,
          journeySlug,
          groupSize: party(),
          preferredSeason: season(),
          message: message().trim(),
          locale: locale(),
        }),
      });

      if (!response.ok) {
        setSubmitError(t("inquiry.errorSubmitFailed"));
        return;
      }

      setSubmitted(true);
    } catch {
      setSubmitError(t("inquiry.errorSubmitFailed"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setName("");
    setEmail("");
    setSelectedJourney(undefined);
    setSeason("spring");
    setParty("couple");
    setInterest("golf-and-culture");
    setMessage("");
    setNameError(false);
    setEmailError(false);
    setSubmitError(null);
    setSubmitted(false);
  };

  return (
    <Show
      when={!submitted()}
      fallback={
        <output class="inquiry-success" aria-live="polite">
          <h3 class="inquiry-success__title">{t("inquiry.successTitle")}</h3>
          <p class="inquiry-success__body">{t("inquiry.successBody")}</p>
          <div>
            <button type="button" class="btn btn--secondary" onClick={handleReset}>
              {t("inquiry.successReset")}
            </button>
          </div>
        </output>
      }
    >
      <form class="inquiry-form" novalidate onSubmit={(event) => void handleSubmit(event)}>
        <div class="inquiry-form__grid">
          <div class="form-field">
            <label class="form-label" for={fieldId("name")}>
              {t("inquiry.nameLabel")}
            </label>
            <input
              id={fieldId("name")}
              name="name"
              type="text"
              class="form-input"
              autocomplete="name"
              required
              placeholder={t("inquiry.namePlaceholder")}
              value={name()}
              onInput={(event) => handleNameInput(event.currentTarget.value)}
              aria-invalid={nameError() ? "true" : undefined}
              aria-describedby={nameError() ? fieldId("name-error") : undefined}
            />
            <Show when={nameError()}>
              <p id={fieldId("name-error")} class="form-error" role="alert">
                {t("inquiry.errorNameRequired")}
              </p>
            </Show>
          </div>

          <div class="form-field">
            <label class="form-label" for={fieldId("email")}>
              {t("inquiry.emailLabel")}
            </label>
            <input
              id={fieldId("email")}
              name="email"
              type="email"
              class="form-input"
              autocomplete="email"
              required
              placeholder={t("inquiry.emailPlaceholder")}
              value={email()}
              onInput={(event) => handleEmailInput(event.currentTarget.value)}
              aria-invalid={emailError() ? "true" : undefined}
              aria-describedby={emailError() ? fieldId("email-error") : undefined}
            />
            <Show when={emailError()}>
              <p id={fieldId("email-error")} class="form-error" role="alert">
                {t("inquiry.errorEmailInvalid")}
              </p>
            </Show>
          </div>

          <div class="form-field form-field--full">
            <label class="form-label" for={fieldId("journey")}>
              {t("inquiry.journeyLabel")}
            </label>
            <select
              id={fieldId("journey")}
              name="journey"
              class="form-select"
              value={journey()}
              onChange={(event) => setSelectedJourney(event.currentTarget.value)}
            >
              <For each={publishedJourneys()}>
                {(item) => (
                  <option value={item.slug}>{getLocalizedText(item.title, locale())}</option>
                )}
              </For>
              <option value={BESPOKE_JOURNEY_VALUE}>{t("inquiry.journeyBespokeOption")}</option>
            </select>
          </div>

          <div class="form-field">
            <label class="form-label" for={fieldId("season")}>
              {t("inquiry.seasonLabel")}
            </label>
            <select
              id={fieldId("season")}
              name="season"
              class="form-select"
              value={season()}
              onChange={(event) => setSeason(event.currentTarget.value)}
            >
              <option value="spring">{t("inquiry.seasonSpring")}</option>
              <option value="autumn">{t("inquiry.seasonAutumn")}</option>
              <option value="custom">{t("inquiry.seasonCustom")}</option>
            </select>
          </div>

          <div class="form-field">
            <label class="form-label" for={fieldId("party")}>
              {t("inquiry.partyLabel")}
            </label>
            <select
              id={fieldId("party")}
              name="party"
              class="form-select"
              value={party()}
              onChange={(event) => setParty(event.currentTarget.value)}
            >
              <option value="couple">{t("inquiry.partyCouple")}</option>
              <option value="small-group">{t("inquiry.partySmallGroup")}</option>
              <option value="private-club">{t("inquiry.partyPrivateClub")}</option>
            </select>
          </div>

          <div class="form-field form-field--full">
            <label class="form-label" for={fieldId("interest")}>
              {t("inquiry.interestLabel")}
            </label>
            <select
              id={fieldId("interest")}
              name="interest"
              class="form-select"
              value={interest()}
              onChange={(event) => setInterest(event.currentTarget.value)}
            >
              <option value="golf-and-culture">{t("inquiry.interestGolfAndCulture")}</option>
              <option value="golf-focus">{t("inquiry.interestGolfFocus")}</option>
              <option value="parallel-program">{t("inquiry.interestParallelProgram")}</option>
            </select>
          </div>

          <div class="form-field form-field--full">
            <label class="form-label" for={fieldId("message")}>
              {t("inquiry.messageLabel")}
            </label>
            <textarea
              id={fieldId("message")}
              name="message"
              class="form-textarea"
              rows={4}
              placeholder={t("inquiry.messagePlaceholder")}
              value={message()}
              onInput={(event) => setMessage(event.currentTarget.value)}
            />
          </div>
        </div>

        <Show when={submitError()}>
          {(errorMessage) => (
            <p class="form-error" role="alert">
              {errorMessage()}
            </p>
          )}
        </Show>

        <div class="form-actions">
          <p class="form-note">{t("inquiry.privacyNote")}</p>
          <button type="submit" class="btn btn--primary" disabled={submitting()}>
            {submitting() ? t("inquiry.submittingCta") : t("inquiry.submitCta")}
          </button>
        </div>
      </form>
    </Show>
  );
}
