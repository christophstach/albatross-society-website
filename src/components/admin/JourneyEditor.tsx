import {
  For,
  Show,
  createEffect,
  createMemo,
  createSignal,
  type Accessor,
  type Setter,
} from "solid-js";
import type {
  JourneyInclusion,
  JourneyMapConfig,
  JourneyStatus,
  JourneyStop,
  LocalizedText,
} from "../../content/journeys/types";
import type { Locale } from "../../i18n";
import type { AdminJourneyDto } from "./types";

export interface JourneyEditorProps {
  readonly initialJourney?: AdminJourneyDto;
  readonly mode: "create" | "edit";
  readonly onSaved?: (slug: string) => void;
  readonly onDeleted?: () => void;
}

interface MutableLocalizedText {
  en: string;
  "zh-Hans": string;
  "zh-Hant": string;
}

interface EditableStopItem {
  readonly key: number;
  readonly value: Accessor<JourneyStop>;
  readonly setValue: Setter<JourneyStop>;
}

interface EditableInclusionItem {
  readonly key: number;
  readonly value: Accessor<JourneyInclusion>;
  readonly setValue: Setter<JourneyInclusion>;
}

const LOCALE_TABS: readonly { readonly locale: Locale; readonly label: string }[] = [
  { locale: "en", label: "EN" },
  { locale: "zh-Hans", label: "简体中文" },
  { locale: "zh-Hant", label: "繁體中文" },
];

const JOURNEY_STATUS_OPTIONS: readonly { readonly value: JourneyStatus; readonly label: string }[] =
  [
    { value: "draft", label: "Draft" },
    { value: "published", label: "Published" },
    { value: "coming-soon", label: "Coming Soon" },
  ];

type LocalizedJourneyField =
  | "title"
  | "subtitle"
  | "eyebrow"
  | "region"
  | "duration"
  | "season"
  | "groupSize"
  | "summary"
  | "mapEyebrow"
  | "mapHeading"
  | "mapIntro"
  | "metaTitle"
  | "metaDescription";

type LocalizedStopField = "number" | "region" | "title" | "summary" | "golf" | "culture" | "stay";
type LocalizedInclusionField = "title" | "body";

const DEFAULT_MAP_CONFIG: JourneyMapConfig = {
  viewBox: "0 0 600 460",
  landmassPath: "M 100 100 L 500 100 L 500 360 L 100 360 Z",
  borderPaths: [],
  routeCurvePath: "M 150 230 Q 300 160 450 230",
  routeLength: 100,
  stops: [
    {
      stopId: "stop-1",
      x: 150,
      y: 230,
      labelX: 150,
      labelY: 205,
      labelAnchor: "middle",
      progress: 0,
    },
  ],
  ariaLabel: {
    en: "Curated journey route map",
    "zh-Hans": "精选旅程路线图",
    "zh-Hant": "精選旅程路線圖",
  },
};

function createEmptyLocalizedText(): MutableLocalizedText {
  return { en: "", "zh-Hans": "", "zh-Hant": "" };
}

function cloneLocalizedText(source?: LocalizedText): MutableLocalizedText {
  return {
    en: source?.en ?? "",
    "zh-Hans": source?.["zh-Hans"] ?? "",
    "zh-Hant": source?.["zh-Hant"] ?? "",
  };
}

function createEmptyStop(index: number): JourneyStop {
  const padded = String(index + 1).padStart(2, "0");
  return {
    id: `stop-${index + 1}`,
    number: { en: padded, "zh-Hans": padded, "zh-Hant": padded },
    region: createEmptyLocalizedText(),
    title: createEmptyLocalizedText(),
    summary: createEmptyLocalizedText(),
    golf: createEmptyLocalizedText(),
    culture: createEmptyLocalizedText(),
    stay: createEmptyLocalizedText(),
  };
}

function createEmptyInclusion(index: number): JourneyInclusion {
  return {
    id: `inclusion-${index + 1}`,
    title: createEmptyLocalizedText(),
    body: createEmptyLocalizedText(),
  };
}

function parseMapConfigJson(raw: string): {
  readonly config: JourneyMapConfig | null;
  readonly error: string | null;
} {
  if (!raw.trim()) {
    return { config: null, error: "Map configuration JSON is required." };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    return {
      config: null,
      error: error instanceof Error ? `Invalid JSON: ${error.message}` : "Invalid JSON syntax.",
    };
  }

  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return { config: null, error: "Map configuration must be a JSON object." };
  }

  const record = parsed as Record<string, unknown>;
  if (typeof record.viewBox !== "string" || typeof record.landmassPath !== "string") {
    return {
      config: null,
      error: 'Map configuration must include string fields "viewBox" and "landmassPath".',
    };
  }
  if (typeof record.routeCurvePath !== "string" || typeof record.routeLength !== "number") {
    return {
      config: null,
      error: 'Map configuration must include "routeCurvePath" (string) and "routeLength" (number).',
    };
  }
  if (!Array.isArray(record.borderPaths) || !Array.isArray(record.stops)) {
    return {
      config: null,
      error: 'Map configuration must include array fields "borderPaths" and "stops".',
    };
  }
  if (
    typeof record.ariaLabel !== "object" ||
    record.ariaLabel === null ||
    Array.isArray(record.ariaLabel)
  ) {
    return {
      config: null,
      error: 'Map configuration must include localized object "ariaLabel".',
    };
  }

  return { config: parsed as JourneyMapConfig, error: null };
}

function moveItem<T>(items: readonly T[], index: number, direction: -1 | 1): T[] {
  const target = index + direction;
  if (target < 0 || target >= items.length) {
    return [...items];
  }
  const next = [...items];
  const currentItem = next[index];
  const swapItem = next[target];
  if (currentItem === undefined || swapItem === undefined) {
    return next;
  }
  next[index] = swapItem;
  next[target] = currentItem;
  return next;
}

async function extractErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const body = (await response.json()) as { error?: string; message?: string };
    return body.error ?? body.message ?? fallback;
  } catch {
    return fallback;
  }
}

export function JourneyEditor(props: JourneyEditorProps) {
  let nextItemKey = 1;

  const makeStopItem = (stop: JourneyStop): EditableStopItem => {
    const [value, setValue] = createSignal<JourneyStop>(stop);
    const key = nextItemKey;
    nextItemKey += 1;
    return { key, value, setValue };
  };

  const makeInclusionItem = (inclusion: JourneyInclusion): EditableInclusionItem => {
    const [value, setValue] = createSignal<JourneyInclusion>(inclusion);
    const key = nextItemKey;
    nextItemKey += 1;
    return { key, value, setValue };
  };

  const [activeLocale, setActiveLocale] = createSignal<Locale>("en");

  // Core fields
  const [slug, setSlug] = createSignal("");
  const [status, setStatus] = createSignal<JourneyStatus>("draft");
  const [featured, setFeatured] = createSignal(false);
  const [sortOrder, setSortOrder] = createSignal(0);
  const [touristTypesText, setTouristTypesText] = createSignal(
    "Golfers, Cultural Travelers, Luxury Travelers",
  );

  // Localized text fields
  const [localizedFields, setLocalizedFields] = createSignal<
    Record<LocalizedJourneyField, MutableLocalizedText>
  >({
    title: createEmptyLocalizedText(),
    subtitle: createEmptyLocalizedText(),
    eyebrow: createEmptyLocalizedText(),
    region: createEmptyLocalizedText(),
    duration: createEmptyLocalizedText(),
    season: createEmptyLocalizedText(),
    groupSize: createEmptyLocalizedText(),
    summary: createEmptyLocalizedText(),
    mapEyebrow: createEmptyLocalizedText(),
    mapHeading: createEmptyLocalizedText(),
    mapIntro: createEmptyLocalizedText(),
    metaTitle: createEmptyLocalizedText(),
    metaDescription: createEmptyLocalizedText(),
  });

  // Repeatable items
  const [stops, setStops] = createSignal<EditableStopItem[]>([]);
  const [inclusions, setInclusions] = createSignal<EditableInclusionItem[]>([]);

  // Map JSON config
  const [mapJson, setMapJson] = createSignal(JSON.stringify(DEFAULT_MAP_CONFIG, null, 2));
  const [mapJsonError, setMapJsonError] = createSignal<string | null>(null);

  // Submission & delete state
  const [submitting, setSubmitting] = createSignal(false);
  const [deleting, setDeleting] = createSignal(false);
  const [confirmDelete, setConfirmDelete] = createSignal(false);
  const [formError, setFormError] = createSignal<string | null>(null);
  const [formSuccess, setFormSuccess] = createSignal<string | null>(null);

  const isEditMode = createMemo(() => props.mode === "edit");

  createEffect(
    () => props.initialJourney,
    (journey) => {
      if (!journey) {
        return;
      }

      setSlug(journey.slug);
      setStatus(journey.status);
      setFeatured(journey.featured);
      setSortOrder(journey.sortOrder);
      setTouristTypesText(journey.touristTypes.join(", "));
      setLocalizedFields({
        title: cloneLocalizedText(journey.title),
        subtitle: cloneLocalizedText(journey.subtitle),
        eyebrow: cloneLocalizedText(journey.eyebrow),
        region: cloneLocalizedText(journey.region),
        duration: cloneLocalizedText(journey.duration),
        season: cloneLocalizedText(journey.season),
        groupSize: cloneLocalizedText(journey.groupSize),
        summary: cloneLocalizedText(journey.summary),
        mapEyebrow: cloneLocalizedText(journey.mapEyebrow),
        mapHeading: cloneLocalizedText(journey.mapHeading),
        mapIntro: cloneLocalizedText(journey.mapIntro),
        metaTitle: cloneLocalizedText(journey.metaTitle),
        metaDescription: cloneLocalizedText(journey.metaDescription),
      });
      setStops(journey.stops.map((stop) => makeStopItem(stop)));
      setInclusions(journey.inclusions.map((inclusion) => makeInclusionItem(inclusion)));
      setMapJson(JSON.stringify(journey.map, null, 2));
      setMapJsonError(null);
      setConfirmDelete(false);
    },
  );

  const getLocalizedField = (field: LocalizedJourneyField): string =>
    localizedFields()[field][activeLocale()];

  const updateLocalizedField = (field: LocalizedJourneyField, value: string): void => {
    const locale = activeLocale();
    setLocalizedFields((prev) => ({
      ...prev,
      [field]: {
        ...prev[field],
        [locale]: value,
      },
    }));
  };

  const updateStopId = (item: EditableStopItem, id: string): void => {
    item.setValue((prev) => ({ ...prev, id }));
  };

  const updateStopLocalizedField = (
    item: EditableStopItem,
    field: LocalizedStopField,
    value: string,
  ): void => {
    const locale = activeLocale();
    item.setValue((prev) => ({
      ...prev,
      [field]: {
        ...prev[field],
        [locale]: value,
      },
    }));
  };

  const handleAddStop = (): void => {
    setStops((prev) => [...prev, makeStopItem(createEmptyStop(prev.length))]);
  };

  const handleMoveStop = (index: number, direction: -1 | 1): void => {
    setStops((prev) => moveItem(prev, index, direction));
  };

  const handleRemoveStop = (key: number): void => {
    setStops((prev) => prev.filter((item) => item.key !== key));
  };

  const updateInclusionId = (item: EditableInclusionItem, id: string): void => {
    item.setValue((prev) => ({ ...prev, id }));
  };

  const updateInclusionLocalizedField = (
    item: EditableInclusionItem,
    field: LocalizedInclusionField,
    value: string,
  ): void => {
    const locale = activeLocale();
    item.setValue((prev) => ({
      ...prev,
      [field]: {
        ...prev[field],
        [locale]: value,
      },
    }));
  };

  const handleAddInclusion = (): void => {
    setInclusions((prev) => [...prev, makeInclusionItem(createEmptyInclusion(prev.length))]);
  };

  const handleMoveInclusion = (index: number, direction: -1 | 1): void => {
    setInclusions((prev) => moveItem(prev, index, direction));
  };

  const handleRemoveInclusion = (key: number): void => {
    setInclusions((prev) => prev.filter((item) => item.key !== key));
  };

  const handleMapJsonInput = (value: string): void => {
    setMapJson(value);
    const { error } = parseMapConfigJson(value);
    setMapJsonError(error);
  };

  const handleSubmit = async (event: SubmitEvent) => {
    event.preventDefault();
    if (submitting()) {
      return;
    }

    setFormError(null);
    setFormSuccess(null);

    const trimmedSlug = slug().trim();
    if (!trimmedSlug) {
      setFormError("Journey slug is required.");
      return;
    }

    const parsedMap = parseMapConfigJson(mapJson());
    setMapJsonError(parsedMap.error);
    if (!parsedMap.config) {
      setFormError(parsedMap.error ?? "Invalid map configuration JSON.");
      return;
    }

    const fields = localizedFields();
    const touristTypes = touristTypesText()
      .split(",")
      .map((entry) => entry.trim())
      .filter(Boolean);

    const payload = {
      slug: trimmedSlug,
      status: status(),
      featured: featured(),
      sortOrder: Number.isFinite(sortOrder()) ? sortOrder() : 0,
      touristTypes,
      title: fields.title,
      subtitle: fields.subtitle,
      eyebrow: fields.eyebrow,
      region: fields.region,
      duration: fields.duration,
      season: fields.season,
      groupSize: fields.groupSize,
      summary: fields.summary,
      mapEyebrow: fields.mapEyebrow,
      mapHeading: fields.mapHeading,
      mapIntro: fields.mapIntro,
      metaTitle: fields.metaTitle,
      metaDescription: fields.metaDescription,
      stops: stops().map((item) => item.value()),
      inclusions: inclusions().map((item) => item.value()),
      map: parsedMap.config,
    };

    setSubmitting(true);

    try {
      const endpoint = isEditMode()
        ? `/api/admin/journeys/${encodeURIComponent(trimmedSlug)}`
        : "/api/admin/journeys";
      const method = isEditMode() ? "PUT" : "POST";

      const response = await fetch(endpoint, {
        method,
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const message = await extractErrorMessage(
          response,
          `Failed to save journey (HTTP ${response.status}).`,
        );
        setFormError(message);
        return;
      }

      const data = (await response.json()) as { journey?: AdminJourneyDto };
      const savedSlug = data.journey?.slug ?? trimmedSlug;
      setFormSuccess(
        isEditMode() ? "Journey changes saved." : `Journey "${savedSlug}" created successfully.`,
      );
      props.onSaved?.(savedSlug);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Unable to save journey.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (deleting() || !isEditMode()) {
      return;
    }

    const targetSlug = slug().trim();
    if (!targetSlug) {
      return;
    }

    setDeleting(true);
    setFormError(null);
    setFormSuccess(null);

    try {
      const response = await fetch(`/api/admin/journeys/${encodeURIComponent(targetSlug)}`, {
        method: "DELETE",
        credentials: "same-origin",
        headers: { Accept: "application/json" },
      });

      if (!response.ok) {
        const message = await extractErrorMessage(
          response,
          `Failed to delete journey (HTTP ${response.status}).`,
        );
        setFormError(message);
        return;
      }

      setConfirmDelete(false);
      props.onDeleted?.();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Unable to delete journey.");
    } finally {
      setDeleting(false);
    }
  };

  const activeLocaleLabel = createMemo(
    () => LOCALE_TABS.find((tab) => tab.locale === activeLocale())?.label ?? "EN",
  );

  return (
    <form class="admin-editor" novalidate onSubmit={(event) => void handleSubmit(event)}>
      <Show when={formError()}>
        {(message) => (
          <div class="admin-alert admin-alert--error" role="alert">
            <span>{message()}</span>
          </div>
        )}
      </Show>

      <Show when={formSuccess()}>
        {(message) => (
          <output class="admin-alert admin-alert--success" aria-live="polite">
            <span>{message()}</span>
          </output>
        )}
      </Show>

      {/* Core Metadata */}
      <fieldset class="admin-section">
        <div class="admin-section__header">
          <div>
            <legend class="admin-section__title">Core Settings</legend>
            <p class="admin-section__subtitle">
              URL identifier, publication visibility, and display ordering.
            </p>
          </div>
        </div>

        <div class="admin-form-grid">
          <div class="admin-field">
            <label class="admin-field" for="journey-slug">
              <span class="admin-label">Slug</span>
              <input
                id="journey-slug"
                name="slug"
                type="text"
                class="admin-input"
                required
                disabled={isEditMode()}
                placeholder="across-iberia"
                value={slug()}
                onInput={(event) => setSlug(event.currentTarget.value)}
              />
            </label>
            <span class="admin-hint">
              {isEditMode()
                ? "Slug cannot be changed after creation."
                : "Lowercase URL segment, e.g. across-iberia."}
            </span>
          </div>

          <label class="admin-field" for="journey-status">
            <span class="admin-label">Status</span>
            <select
              id="journey-status"
              name="status"
              class="admin-select"
              value={status()}
              onChange={(event) => setStatus(event.currentTarget.value as JourneyStatus)}
            >
              <For each={JOURNEY_STATUS_OPTIONS}>
                {(option) => <option value={option.value}>{option.label}</option>}
              </For>
            </select>
          </label>

          <label class="admin-field" for="journey-sort-order">
            <span class="admin-label">Sort Order</span>
            <input
              id="journey-sort-order"
              name="sortOrder"
              type="number"
              class="admin-input"
              value={sortOrder()}
              onInput={(event) => setSortOrder(Number(event.currentTarget.value))}
            />
          </label>

          <div class="admin-field">
            <label class="admin-checkbox" for="journey-featured">
              <input
                id="journey-featured"
                name="featured"
                type="checkbox"
                checked={featured()}
                onChange={(event) => setFeatured(event.currentTarget.checked)}
              />
              <span>Featured journey on home page</span>
            </label>
          </div>

          <label class="admin-field admin-field--full" for="journey-tourist-types">
            <span class="admin-label">Tourist Types (comma-separated)</span>
            <input
              id="journey-tourist-types"
              name="touristTypes"
              type="text"
              class="admin-input"
              placeholder="Golfers, Cultural Travelers, Luxury Travelers"
              value={touristTypesText()}
              onInput={(event) => setTouristTypesText(event.currentTarget.value)}
            />
          </label>
        </div>
      </fieldset>

      {/* Localized Copy */}
      <fieldset class="admin-section">
        <div class="admin-section__header">
          <div>
            <legend class="admin-section__title">Localized Content</legend>
            <p class="admin-section__subtitle">
              Editing copy for <strong>{activeLocaleLabel()}</strong> ({activeLocale()}). Switch
              tabs to edit all three languages.
            </p>
          </div>

          <div class="admin-tabs" role="tablist" aria-label="Content language">
            <For each={LOCALE_TABS}>
              {(tab) => (
                <button
                  type="button"
                  role="tab"
                  id={`locale-tab-${tab.locale}`}
                  aria-selected={activeLocale() === tab.locale ? "true" : "false"}
                  aria-controls="localized-content-panel"
                  class={
                    activeLocale() === tab.locale ? "admin-tab admin-tab--active" : "admin-tab"
                  }
                  onClick={() => setActiveLocale(tab.locale)}
                >
                  {tab.label}
                </button>
              )}
            </For>
          </div>
        </div>

        <div
          id="localized-content-panel"
          role="tabpanel"
          aria-labelledby={`locale-tab-${activeLocale()}`}
          class="admin-form-grid"
        >
          <div class="admin-field">
            <label class="admin-label" for="journey-title">
              Title ({activeLocaleLabel()})
            </label>
            <input
              id="journey-title"
              type="text"
              class="admin-input"
              value={getLocalizedField("title")}
              onInput={(event) => updateLocalizedField("title", event.currentTarget.value)}
            />
          </div>

          <div class="admin-field">
            <label class="admin-label" for="journey-eyebrow">
              Eyebrow ({activeLocaleLabel()})
            </label>
            <input
              id="journey-eyebrow"
              type="text"
              class="admin-input"
              value={getLocalizedField("eyebrow")}
              onInput={(event) => updateLocalizedField("eyebrow", event.currentTarget.value)}
            />
          </div>

          <div class="admin-field admin-field--full">
            <label class="admin-label" for="journey-subtitle">
              Subtitle ({activeLocaleLabel()})
            </label>
            <input
              id="journey-subtitle"
              type="text"
              class="admin-input"
              value={getLocalizedField("subtitle")}
              onInput={(event) => updateLocalizedField("subtitle", event.currentTarget.value)}
            />
          </div>

          <div class="admin-field">
            <label class="admin-label" for="journey-region">
              Region ({activeLocaleLabel()})
            </label>
            <input
              id="journey-region"
              type="text"
              class="admin-input"
              value={getLocalizedField("region")}
              onInput={(event) => updateLocalizedField("region", event.currentTarget.value)}
            />
          </div>

          <div class="admin-field">
            <label class="admin-label" for="journey-duration">
              Duration ({activeLocaleLabel()})
            </label>
            <input
              id="journey-duration"
              type="text"
              class="admin-input"
              value={getLocalizedField("duration")}
              onInput={(event) => updateLocalizedField("duration", event.currentTarget.value)}
            />
          </div>

          <div class="admin-field">
            <label class="admin-label" for="journey-season">
              Season ({activeLocaleLabel()})
            </label>
            <input
              id="journey-season"
              type="text"
              class="admin-input"
              value={getLocalizedField("season")}
              onInput={(event) => updateLocalizedField("season", event.currentTarget.value)}
            />
          </div>

          <div class="admin-field">
            <label class="admin-label" for="journey-group-size">
              Group Size ({activeLocaleLabel()})
            </label>
            <input
              id="journey-group-size"
              type="text"
              class="admin-input"
              value={getLocalizedField("groupSize")}
              onInput={(event) => updateLocalizedField("groupSize", event.currentTarget.value)}
            />
          </div>

          <div class="admin-field admin-field--full">
            <label class="admin-label" for="journey-summary">
              Summary ({activeLocaleLabel()})
            </label>
            <textarea
              id="journey-summary"
              class="admin-textarea"
              rows={3}
              value={getLocalizedField("summary")}
              onInput={(event) => updateLocalizedField("summary", event.currentTarget.value)}
            />
          </div>

          <div class="admin-field">
            <label class="admin-label" for="journey-map-eyebrow">
              Map Eyebrow ({activeLocaleLabel()})
            </label>
            <input
              id="journey-map-eyebrow"
              type="text"
              class="admin-input"
              value={getLocalizedField("mapEyebrow")}
              onInput={(event) => updateLocalizedField("mapEyebrow", event.currentTarget.value)}
            />
          </div>

          <div class="admin-field">
            <label class="admin-label" for="journey-map-heading">
              Map Heading ({activeLocaleLabel()})
            </label>
            <input
              id="journey-map-heading"
              type="text"
              class="admin-input"
              value={getLocalizedField("mapHeading")}
              onInput={(event) => updateLocalizedField("mapHeading", event.currentTarget.value)}
            />
          </div>

          <div class="admin-field admin-field--full">
            <label class="admin-label" for="journey-map-intro">
              Map Intro ({activeLocaleLabel()})
            </label>
            <textarea
              id="journey-map-intro"
              class="admin-textarea"
              rows={3}
              value={getLocalizedField("mapIntro")}
              onInput={(event) => updateLocalizedField("mapIntro", event.currentTarget.value)}
            />
          </div>

          <div class="admin-field">
            <label class="admin-label" for="journey-meta-title">
              SEO Meta Title ({activeLocaleLabel()})
            </label>
            <input
              id="journey-meta-title"
              type="text"
              class="admin-input"
              value={getLocalizedField("metaTitle")}
              onInput={(event) => updateLocalizedField("metaTitle", event.currentTarget.value)}
            />
          </div>

          <div class="admin-field admin-field--full">
            <label class="admin-label" for="journey-meta-description">
              SEO Meta Description ({activeLocaleLabel()})
            </label>
            <textarea
              id="journey-meta-description"
              class="admin-textarea"
              rows={2}
              value={getLocalizedField("metaDescription")}
              onInput={(event) =>
                updateLocalizedField("metaDescription", event.currentTarget.value)
              }
            />
          </div>
        </div>
      </fieldset>

      {/* Repeatable Stops */}
      <fieldset class="admin-section">
        <div class="admin-section__header">
          <div>
            <legend class="admin-section__title">Route Stops ({stops().length})</legend>
            <p class="admin-section__subtitle">
              Editing stop copy for <strong>{activeLocaleLabel()}</strong> ({activeLocale()}).
            </p>
          </div>

          <button
            type="button"
            class="admin-btn admin-btn--secondary admin-btn--sm"
            onClick={handleAddStop}
          >
            Add Stop
          </button>
        </div>

        <Show
          when={stops().length > 0}
          fallback={
            <p class="admin-empty">No stops added yet. Click &ldquo;Add Stop&rdquo; to begin.</p>
          }
        >
          <div class="admin-repeater">
            <For each={stops()}>
              {(item, index) => (
                <fieldset class="admin-repeater-item">
                  <div class="admin-repeater-item__header">
                    <legend class="admin-repeater-item__legend">
                      Stop {index() + 1}: {item.value().id || "Untitled"}
                    </legend>
                    <div class="admin-repeater-item__actions">
                      <button
                        type="button"
                        class="admin-btn admin-btn--ghost admin-btn--sm"
                        disabled={index() === 0}
                        onClick={() => handleMoveStop(index(), -1)}
                      >
                        Move Up
                      </button>
                      <button
                        type="button"
                        class="admin-btn admin-btn--ghost admin-btn--sm"
                        disabled={index() === stops().length - 1}
                        onClick={() => handleMoveStop(index(), 1)}
                      >
                        Move Down
                      </button>
                      <button
                        type="button"
                        class="admin-btn admin-btn--danger admin-btn--sm"
                        onClick={() => handleRemoveStop(item.key)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>

                  <div class="admin-form-grid">
                    <label class="admin-field" for={`stop-${item.key}-id`}>
                      <span class="admin-label">Stop ID</span>
                      <input
                        id={`stop-${item.key}-id`}
                        type="text"
                        class="admin-input"
                        value={item.value().id}
                        onInput={(event) => updateStopId(item, event.currentTarget.value)}
                      />
                    </label>

                    <div class="admin-field">
                      <label class="admin-label" for={`stop-${item.key}-number`}>
                        Chapter Number ({activeLocaleLabel()})
                      </label>
                      <input
                        id={`stop-${item.key}-number`}
                        type="text"
                        class="admin-input"
                        value={item.value().number[activeLocale()]}
                        onInput={(event) =>
                          updateStopLocalizedField(item, "number", event.currentTarget.value)
                        }
                      />
                    </div>

                    <div class="admin-field">
                      <label class="admin-label" for={`stop-${item.key}-region`}>
                        Region ({activeLocaleLabel()})
                      </label>
                      <input
                        id={`stop-${item.key}-region`}
                        type="text"
                        class="admin-input"
                        value={item.value().region[activeLocale()]}
                        onInput={(event) =>
                          updateStopLocalizedField(item, "region", event.currentTarget.value)
                        }
                      />
                    </div>

                    <div class="admin-field">
                      <label class="admin-label" for={`stop-${item.key}-title`}>
                        Title ({activeLocaleLabel()})
                      </label>
                      <input
                        id={`stop-${item.key}-title`}
                        type="text"
                        class="admin-input"
                        value={item.value().title[activeLocale()]}
                        onInput={(event) =>
                          updateStopLocalizedField(item, "title", event.currentTarget.value)
                        }
                      />
                    </div>

                    <div class="admin-field admin-field--full">
                      <label class="admin-label" for={`stop-${item.key}-summary`}>
                        Summary ({activeLocaleLabel()})
                      </label>
                      <textarea
                        id={`stop-${item.key}-summary`}
                        class="admin-textarea"
                        rows={2}
                        value={item.value().summary[activeLocale()]}
                        onInput={(event) =>
                          updateStopLocalizedField(item, "summary", event.currentTarget.value)
                        }
                      />
                    </div>

                    <div class="admin-field">
                      <label class="admin-label" for={`stop-${item.key}-golf`}>
                        Golf ({activeLocaleLabel()})
                      </label>
                      <textarea
                        id={`stop-${item.key}-golf`}
                        class="admin-textarea"
                        rows={2}
                        value={item.value().golf[activeLocale()]}
                        onInput={(event) =>
                          updateStopLocalizedField(item, "golf", event.currentTarget.value)
                        }
                      />
                    </div>

                    <div class="admin-field">
                      <label class="admin-label" for={`stop-${item.key}-culture`}>
                        Culture ({activeLocaleLabel()})
                      </label>
                      <textarea
                        id={`stop-${item.key}-culture`}
                        class="admin-textarea"
                        rows={2}
                        value={item.value().culture[activeLocale()]}
                        onInput={(event) =>
                          updateStopLocalizedField(item, "culture", event.currentTarget.value)
                        }
                      />
                    </div>

                    <div class="admin-field admin-field--full">
                      <label class="admin-label" for={`stop-${item.key}-stay`}>
                        Stay ({activeLocaleLabel()})
                      </label>
                      <textarea
                        id={`stop-${item.key}-stay`}
                        class="admin-textarea"
                        rows={2}
                        value={item.value().stay[activeLocale()]}
                        onInput={(event) =>
                          updateStopLocalizedField(item, "stay", event.currentTarget.value)
                        }
                      />
                    </div>
                  </div>
                </fieldset>
              )}
            </For>
          </div>
        </Show>
      </fieldset>

      {/* Repeatable Inclusions */}
      <fieldset class="admin-section">
        <div class="admin-section__header">
          <div>
            <legend class="admin-section__title">Inclusions ({inclusions().length})</legend>
            <p class="admin-section__subtitle">
              Editing inclusion copy for <strong>{activeLocaleLabel()}</strong> ({activeLocale()}).
            </p>
          </div>

          <button
            type="button"
            class="admin-btn admin-btn--secondary admin-btn--sm"
            onClick={handleAddInclusion}
          >
            Add Inclusion
          </button>
        </div>

        <Show
          when={inclusions().length > 0}
          fallback={
            <p class="admin-empty">
              No inclusions added yet. Click &ldquo;Add Inclusion&rdquo; to begin.
            </p>
          }
        >
          <div class="admin-repeater">
            <For each={inclusions()}>
              {(item, index) => (
                <fieldset class="admin-repeater-item">
                  <div class="admin-repeater-item__header">
                    <legend class="admin-repeater-item__legend">
                      Inclusion {index() + 1}: {item.value().id || "Untitled"}
                    </legend>
                    <div class="admin-repeater-item__actions">
                      <button
                        type="button"
                        class="admin-btn admin-btn--ghost admin-btn--sm"
                        disabled={index() === 0}
                        onClick={() => handleMoveInclusion(index(), -1)}
                      >
                        Move Up
                      </button>
                      <button
                        type="button"
                        class="admin-btn admin-btn--ghost admin-btn--sm"
                        disabled={index() === inclusions().length - 1}
                        onClick={() => handleMoveInclusion(index(), 1)}
                      >
                        Move Down
                      </button>
                      <button
                        type="button"
                        class="admin-btn admin-btn--danger admin-btn--sm"
                        onClick={() => handleRemoveInclusion(item.key)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>

                  <div class="admin-form-grid">
                    <label class="admin-field" for={`inclusion-${item.key}-id`}>
                      <span class="admin-label">Inclusion ID</span>
                      <input
                        id={`inclusion-${item.key}-id`}
                        type="text"
                        class="admin-input"
                        value={item.value().id}
                        onInput={(event) => updateInclusionId(item, event.currentTarget.value)}
                      />
                    </label>

                    <div class="admin-field">
                      <label class="admin-label" for={`inclusion-${item.key}-title`}>
                        Title ({activeLocaleLabel()})
                      </label>
                      <input
                        id={`inclusion-${item.key}-title`}
                        type="text"
                        class="admin-input"
                        value={item.value().title[activeLocale()]}
                        onInput={(event) =>
                          updateInclusionLocalizedField(item, "title", event.currentTarget.value)
                        }
                      />
                    </div>

                    <div class="admin-field admin-field--full">
                      <label class="admin-label" for={`inclusion-${item.key}-body`}>
                        Description ({activeLocaleLabel()})
                      </label>
                      <textarea
                        id={`inclusion-${item.key}-body`}
                        class="admin-textarea"
                        rows={2}
                        value={item.value().body[activeLocale()]}
                        onInput={(event) =>
                          updateInclusionLocalizedField(item, "body", event.currentTarget.value)
                        }
                      />
                    </div>
                  </div>
                </fieldset>
              )}
            </For>
          </div>
        </Show>
      </fieldset>

      {/* Map Configuration JSON */}
      <fieldset class="admin-section">
        <div class="admin-section__header">
          <div>
            <legend class="admin-section__title">Map Configuration (JSON)</legend>
            <p class="admin-section__subtitle">
              SVG geometry, stop coordinates, and localized accessible label for the route map.
            </p>
          </div>
        </div>

        <div class="admin-field">
          <label class="admin-field" for="journey-map-json">
            <span class="admin-label">JourneyMapConfig JSON</span>
            <textarea
              id="journey-map-json"
              name="map"
              class="admin-textarea admin-textarea--code"
              rows={12}
              value={mapJson()}
              onInput={(event) => handleMapJsonInput(event.currentTarget.value)}
              aria-invalid={mapJsonError() ? "true" : undefined}
              aria-describedby={mapJsonError() ? "journey-map-json-error" : undefined}
            />
          </label>
          <Show when={mapJsonError()}>
            {(error) => (
              <p id="journey-map-json-error" class="admin-field-error" role="alert">
                {error()}
              </p>
            )}
          </Show>
        </div>
      </fieldset>

      {/* Actions Bar */}
      <div class="admin-actions-bar">
        <div class="admin-actions-bar__group">
          <Show when={isEditMode()}>
            <Show
              when={confirmDelete()}
              fallback={
                <button
                  type="button"
                  class="admin-btn admin-btn--danger"
                  disabled={deleting() || submitting()}
                  onClick={() => setConfirmDelete(true)}
                >
                  Delete Journey
                </button>
              }
            >
              <fieldset class="admin-confirm" aria-label="Confirm journey deletion">
                <span>Delete &ldquo;{slug()}&rdquo; permanently?</span>
                <button
                  type="button"
                  class="admin-btn admin-btn--danger admin-btn--sm"
                  disabled={deleting()}
                  onClick={() => void handleDelete()}
                >
                  {deleting() ? "Deleting…" : "Confirm Delete"}
                </button>
                <button
                  type="button"
                  class="admin-btn admin-btn--secondary admin-btn--sm"
                  disabled={deleting()}
                  onClick={() => setConfirmDelete(false)}
                >
                  Cancel
                </button>
              </fieldset>
            </Show>
          </Show>
        </div>

        <div class="admin-actions-bar__group">
          <button
            type="submit"
            class="admin-btn admin-btn--primary"
            disabled={submitting() || deleting()}
          >
            {submitting() ? "Saving…" : isEditMode() ? "Save Changes" : "Create Journey"}
          </button>
        </div>
      </div>
    </form>
  );
}
