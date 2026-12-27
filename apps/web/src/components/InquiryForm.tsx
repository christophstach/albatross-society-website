import { isServer } from "@solidjs/web";
import { For, Show, createEffect, createMemo, createSignal } from "solid-js";
import {
  EMAIL_PATTERN,
  MAX_NAME_LENGTH,
  MAX_EMAIL_LENGTH,
  MAX_MESSAGE_LENGTH,
} from "../content/inquiry";
import { getLocalizedText } from "../content/journeys";
import { useI18n } from "../i18n";
import { usePublishedJourneys } from "../lib/journeysStore";
import { useOptionalLocation, useReplaceSearchParam } from "../lib/router-hooks";

const BESPOKE_JOURNEY_VALUE = "bespoke";

function handleBeforeUnload(event: BeforeUnloadEvent): void {
  event.preventDefault();
}

const SEASON_OPTIONS = [
  { value: "spring", labelKey: "inquiry.seasonSpring" },
  { value: "autumn", labelKey: "inquiry.seasonAutumn" },
  { value: "custom", labelKey: "inquiry.seasonCustom" },
] as const;

const PARTY_OPTIONS = [
  { value: "couple", labelKey: "inquiry.partyCouple" },
  { value: "small-group", labelKey: "inquiry.partySmallGroup" },
  { value: "private-club", labelKey: "inquiry.partyPrivateClub" },
] as const;

const INTEREST_LABEL_KEYS = {
  "golf-and-culture": "inquiry.interestGolfAndCulture",
  "golf-focus": "inquiry.interestGolfFocus",
  "parallel-program": "inquiry.interestParallelProgram",
} as const;

export interface InquiryFormProps {
  readonly idPrefix?: string;
  readonly initialJourney?: string;
}

function submitErrorKey(status: number) {
  switch (status) {
    case 400:
      // The form already checks every visible field, so a spam check failed, usually timing.
      return "inquiry.errorTooSoon";
    case 413:
      return "inquiry.errorTooLarge";
    case 429:
      return "inquiry.errorTooMany";
    default:
      return "inquiry.errorSubmitFailed";
  }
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
  const { locale, t, localizePath, formatNumber } = useI18n();
  const location = useOptionalLocation();
  const replaceParam = useReplaceSearchParam();

  const publishedJourneys = usePublishedJourneys();

  const publishedSlugs = createMemo(() => publishedJourneys().map((item) => item.slug));

  const queryJourney = createMemo(() => {
    const search = location?.().searchStr;
    if (!search) {
      return undefined;
    }
    const params = new URLSearchParams(search);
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

  const [attempted, setAttempted] = createSignal(false);
  const emphasisPrefix = createMemo(() => {
    const key =
      INTEREST_LABEL_KEYS[interest() as keyof typeof INTEREST_LABEL_KEYS] ??
      "inquiry.interestGolfAndCulture";
    return `[Emphasis: ${t(key)}]`;
  });
  const lengthError = (value: string, limit: number) =>
    value.trim().length > limit ? t("inquiry.errorLength", { limit: formatNumber(limit) }) : "";
  const nameError = () =>
    lengthError(name(), MAX_NAME_LENGTH) ||
    (attempted() && !name().trim() ? t("inquiry.errorNameRequired") : "");
  const emailError = () =>
    lengthError(email(), MAX_EMAIL_LENGTH) ||
    (attempted() && !EMAIL_PATTERN.test(email().trim()) ? t("inquiry.errorEmailInvalid") : "");
  const messageError = () =>
    lengthError(message(), MAX_MESSAGE_LENGTH - emphasisPrefix().length - 2);
  const [submitting, setSubmitting] = createSignal(false);
  const [submitError, setSubmitError] = createSignal<string | null>(null);
  const [submitted, setSubmitted] = createSignal(false);

  let nameInputRef: HTMLInputElement | undefined;
  let emailInputRef: HTMLInputElement | undefined;
  let messageInputRef: HTMLTextAreaElement | undefined;
  let honeypotRef: HTMLInputElement | undefined;
  let formShownAt = 0;
  let successRef: HTMLHeadingElement | undefined;
  createEffect(
    () => submitted(),
    (success, previous) => {
      if (success) {
        successRef?.focus();
        successRef?.scrollIntoView?.({ block: "center" });
      } else if (previous) {
        nameInputRef?.focus();
      }
    },
  );

  const isDirty = createMemo(
    () =>
      !submitted() &&
      (name().trim().length > 0 ||
        email().trim().length > 0 ||
        message().trim().length > 0 ||
        season() !== "spring" ||
        party() !== "couple" ||
        interest() !== "golf-and-culture"),
  );

  createEffect(
    () => (isServer ? false : isDirty()),
    (dirty) => {
      if (!dirty || typeof window === "undefined") {
        return;
      }

      window.addEventListener("beforeunload", handleBeforeUnload);
      return () => {
        window.removeEventListener("beforeunload", handleBeforeUnload);
      };
    },
  );

  const journey = createMemo(() => selectedJourney() ?? defaultJourney());

  const fieldId = (field: string) => `${props.idPrefix ?? "inquiry"}-${field}`;

  const handleSubmit = async (event: SubmitEvent) => {
    event.preventDefault();

    if (submitting()) {
      return;
    }

    const trimmedName = name().trim();
    const trimmedEmail = email().trim();
    setAttempted(true);
    setSubmitError(null);
    const invalidField =
      !trimmedName || nameError()
        ? nameInputRef
        : !EMAIL_PATTERN.test(trimmedEmail) || emailError()
          ? emailInputRef
          : messageError()
            ? messageInputRef
            : undefined;
    if (invalidField) {
      invalidField.focus();
      return;
    }

    const activeJourney = journey();
    const journeySlug = activeJourney === BESPOKE_JOURNEY_VALUE ? null : activeJourney;
    const trimmedMessage = message().trim();
    const submittedMessage = trimmedMessage
      ? `${emphasisPrefix()}\n\n${trimmedMessage}`
      : emphasisPrefix();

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
          message: submittedMessage,
          locale: locale(),
          website: honeypotRef?.value ?? "",
          elapsedMs: Math.floor(performance.now() - formShownAt),
        }),
      });

      if (!response.ok) {
        setSubmitError(t(submitErrorKey(response.status)));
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
    setAttempted(false);
    setSubmitError(null);
    setSubmitted(false);
  };

  return (
    <Show
      when={!submitted()}
      fallback={
        <div class="inquiry-success" aria-live="polite">
          <h3
            ref={(el) => {
              successRef = el;
            }}
            tabindex={-1}
            class="inquiry-success__title"
          >
            {t("inquiry.successTitle")}
          </h3>
          <p class="inquiry-success__body">{t("inquiry.successBody")}</p>
          <div>
            <button type="button" class="btn btn--secondary" onClick={handleReset}>
              {t("inquiry.successReset")}
            </button>
          </div>
        </div>
      }
    >
      <form
        // Runs in the browser each time the form appears, including after "send another".
        ref={() => {
          formShownAt = performance.now();
        }}
        class="inquiry-form"
        novalidate
        onInput={() => setSubmitError(null)}
        onSubmit={(event) => void handleSubmit(event)}
      >
        <div class="sr-only" aria-hidden="true">
          <input
            ref={(el) => {
              honeypotRef = el;
            }}
            name="website"
            type="text"
            tabindex={-1}
            autocomplete="off"
          />
        </div>
        <div class="inquiry-form__grid">
          <div class="form-field">
            <label class="form-label" for={fieldId("name")}>
              {t("inquiry.nameLabel")}
            </label>
            <input
              ref={(el) => {
                nameInputRef = el;
              }}
              id={fieldId("name")}
              name="name"
              type="text"
              class="form-input"
              autocomplete="name"
              required
              placeholder={t("inquiry.namePlaceholder")}
              value={name()}
              onInput={(event) => setName(event.currentTarget.value)}
              aria-invalid={nameError() ? "true" : undefined}
              aria-describedby={nameError() ? fieldId("name-error") : undefined}
            />
            <Show when={nameError()}>
              <p id={fieldId("name-error")} class="form-error" role="alert" aria-live="polite">
                {nameError()}
              </p>
            </Show>
          </div>

          <div class="form-field">
            <label class="form-label" for={fieldId("email")}>
              {t("inquiry.emailLabel")}
            </label>
            <input
              ref={(el) => {
                emailInputRef = el;
              }}
              id={fieldId("email")}
              name="email"
              type="email"
              inputmode="email"
              spellcheck={false}
              class="form-input"
              autocomplete="email"
              required
              placeholder={t("inquiry.emailPlaceholder")}
              value={email()}
              onInput={(event) => setEmail(event.currentTarget.value)}
              aria-invalid={emailError() ? "true" : undefined}
              aria-describedby={emailError() ? fieldId("email-error") : undefined}
            />
            <Show when={emailError()}>
              <p id={fieldId("email-error")} class="form-error" role="alert" aria-live="polite">
                {emailError()}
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
              autocomplete="off"
              onChange={(event) => {
                const slug = event.currentTarget.value;
                setSelectedJourney(slug);
                replaceParam("journey", slug);
              }}
            >
              <For each={publishedJourneys()} keyed={(item) => item.slug}>
                {(item) => (
                  <option value={item().slug}>{getLocalizedText(item().title, locale())}</option>
                )}
              </For>
              <option value={BESPOKE_JOURNEY_VALUE}>{t("inquiry.journeyBespokeOption")}</option>
            </select>
          </div>

          <fieldset class="form-field form-field--full form-radio-fieldset">
            <legend class="form-label">{t("inquiry.seasonLabel")}</legend>
            <div class="form-radio-group">
              <For each={SEASON_OPTIONS}>
                {(option) => (
                  <label
                    class={
                      season() === option.value
                        ? "form-radio-option form-radio-option--checked"
                        : "form-radio-option"
                    }
                  >
                    <input
                      type="radio"
                      name="season"
                      value={option.value}
                      checked={season() === option.value}
                      onChange={() => setSeason(option.value)}
                    />
                    <span>{t(option.labelKey)}</span>
                  </label>
                )}
              </For>
            </div>
          </fieldset>

          <fieldset class="form-field form-field--full form-radio-fieldset">
            <legend class="form-label">{t("inquiry.partyLabel")}</legend>
            <div class="form-radio-group">
              <For each={PARTY_OPTIONS}>
                {(option) => (
                  <label
                    class={
                      party() === option.value
                        ? "form-radio-option form-radio-option--checked"
                        : "form-radio-option"
                    }
                  >
                    <input
                      type="radio"
                      name="party"
                      value={option.value}
                      checked={party() === option.value}
                      onChange={() => setParty(option.value)}
                    />
                    <span>{t(option.labelKey)}</span>
                  </label>
                )}
              </For>
            </div>
          </fieldset>

          <div class="form-field form-field--full">
            <label class="form-label" for={fieldId("interest")}>
              {t("inquiry.interestLabel")}
            </label>
            <select
              id={fieldId("interest")}
              name="interest"
              autocomplete="off"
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
              autocomplete="off"
              ref={(el) => {
                messageInputRef = el;
              }}
              aria-invalid={messageError() ? "true" : undefined}
              aria-describedby={messageError() ? fieldId("message-error") : undefined}
              class="form-textarea"
              rows={4}
              placeholder={t("inquiry.messagePlaceholder")}
              value={message()}
              onInput={(event) => setMessage(event.currentTarget.value)}
            />
            <Show when={messageError()}>
              <p id={fieldId("message-error")} class="form-error" role="alert" aria-live="polite">
                {messageError()}
              </p>
            </Show>
          </div>
        </div>

        <Show when={submitError()}>
          {(errorMessage) => (
            <p class="form-error" role="alert" aria-live="polite">
              {errorMessage()}
            </p>
          )}
        </Show>

        <div class="form-actions">
          <p class="form-note">
            {t("inquiry.privacyNote")}{" "}
            <a class="inquiry-form__privacy-link" href={localizePath("/privacy")}>
              {t("inquiry.privacyLink")}
            </a>
          </p>
          <button type="submit" class="btn btn--primary" disabled={submitting()}>
            <Show when={submitting()}>
              <span class="btn-spinner" aria-hidden="true" />
            </Show>
            <span>{submitting() ? t("inquiry.submittingCta") : t("inquiry.submitCta")}</span>
          </button>
        </div>
      </form>
    </Show>
  );
}
