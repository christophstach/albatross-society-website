import { isServer } from "@solidjs/web";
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
  Journey,
  JourneyInclusion,
  JourneyMapConfig,
  JourneyStatus,
  JourneyStop,
  LocalizedText,
} from "../../content/journeys/types";
import type { MediaImage } from "../../content/media";
import { I18nProvider, SUPPORTED_LOCALES, type Locale } from "../../i18n";
import { RouteMap } from "../RouteMap";
import { ImageUploadField } from "./ImageUploadField";
import { RouteMapBuilder } from "./RouteMapBuilder";
import { getMapPresetById } from "./mapPresets";
import {
  clampMapPoint,
  computeLabelPlacement,
  computeLocaleCompleteness,
  ensureUniqueId,
  slugify,
  syncMapConfigWithStops,
} from "./routeGeometry";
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

type EditorStepId = "basics" | "route" | "inclusions" | "publish";

const EDITOR_STEPS: readonly {
  readonly id: EditorStepId;
  readonly number: number;
  readonly label: string;
}[] = [
  { id: "basics", number: 1, label: "Basics" },
  { id: "route", number: 2, label: "Route & Map" },
  { id: "inclusions", number: 3, label: "Inclusions" },
  { id: "publish", number: 4, label: "SEO & Publish" },
];

function handleBeforeUnload(event: BeforeUnloadEvent): void {
  event.preventDefault();
}

function isEditorStepId(value: string | null): value is EditorStepId {
  return value === "basics" || value === "route" || value === "inclusions" || value === "publish";
}

function isSupportedLocale(value: string | null): value is Locale {
  return value === "en" || value === "zh-Hans" || value === "zh-Hant";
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

const INCLUSION_STARTERS: readonly {
  readonly id: string;
  readonly label: string;
  readonly title: LocalizedText;
}[] = [
  {
    id: "preferred-golf-access",
    label: "Preferred Golf Access",
    title: {
      en: "Preferred Golf Access",
      "zh-Hans": "优选球场礼遇",
      "zh-Hant": "優選球場禮遇",
    },
  },
  {
    id: "handpicked-stays",
    label: "Handpicked Stays",
    title: {
      en: "Handpicked Stays",
      "zh-Hans": "甄选下榻酒店",
      "zh-Hant": "甄選下榻酒店",
    },
  },
  {
    id: "private-transfers",
    label: "Private Transfers",
    title: {
      en: "Private Transfers",
      "zh-Hans": "专属私人接送",
      "zh-Hant": "專屬私人接送",
    },
  },
  {
    id: "companion-experiences",
    label: "Companion Experiences",
    title: {
      en: "Companion Experiences",
      "zh-Hans": "同行者文化体验",
      "zh-Hant": "同行者文化體驗",
    },
  },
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

function createDefaultMapConfig(): JourneyMapConfig {
  const preset = getMapPresetById("iberia");
  return {
    viewBox: preset.viewBox,
    landmassPath: preset.landmassPath,
    ...(preset.islandPaths ? { islandPaths: [...preset.islandPaths] } : {}),
    borderPaths: [...preset.borderPaths],
    ...(preset.coordinateLabels
      ? { coordinateLabels: preset.coordinateLabels.map((label) => ({ ...label })) }
      : {}),
    routeCurvePath: "",
    routeLength: 100,
    stops: [],
    ariaLabel: { ...preset.ariaLabel },
  };
}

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

function formatChapterNumber(index: number): string {
  return String(index + 1).padStart(2, "0");
}

function isAutoChapterNumber(value: string): boolean {
  const trimmed = value.trim();
  return trimmed === "" || /^\d{1,2}$/.test(trimmed);
}

function createEmptyStop(id: string, index: number): JourneyStop {
  const padded = formatChapterNumber(index);
  return {
    id,
    number: { en: padded, "zh-Hans": padded, "zh-Hant": padded },
    region: createEmptyLocalizedText(),
    title: createEmptyLocalizedText(),
    summary: createEmptyLocalizedText(),
    golf: createEmptyLocalizedText(),
    culture: createEmptyLocalizedText(),
    stay: createEmptyLocalizedText(),
  };
}

function createEmptyInclusion(id: string, initialTitle?: LocalizedText): JourneyInclusion {
  return {
    id,
    title: initialTitle ? cloneLocalizedText(initialTitle) : createEmptyLocalizedText(),
    body: createEmptyLocalizedText(),
  };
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
  let toolbarRef: HTMLDivElement | undefined;
  let titleInputRef: HTMLInputElement | undefined;
  let slugInputRef: HTMLInputElement | undefined;
  const stepTabRefs = new Map<EditorStepId, HTMLButtonElement>();
  const localeTabRefs = new Map<Locale, HTMLButtonElement>();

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

  const initialParams =
    !isServer && typeof window !== "undefined"
      ? new URLSearchParams(window.location.search)
      : undefined;
  const initialStepParam = initialParams?.get("step") ?? null;
  const initialLocaleParam = initialParams?.get("lang") ?? null;

  const [activeStep, setActiveStep] = createSignal<EditorStepId>(
    isEditorStepId(initialStepParam) ? initialStepParam : "basics",
  );
  const [activeLocale, setActiveLocale] = createSignal<Locale>(
    isSupportedLocale(initialLocaleParam) ? initialLocaleParam : "en",
  );
  const [isDirty, setIsDirty] = createSignal(false);
  const [confirmRemoveStopKey, setConfirmRemoveStopKey] = createSignal<number | null>(null);
  const [confirmRemoveInclusionKey, setConfirmRemoveInclusionKey] = createSignal<number | null>(
    null,
  );

  const syncEditorUrlParams = (next: { step?: EditorStepId; lang?: Locale }) => {
    if (isServer || typeof window === "undefined") {
      return;
    }
    try {
      const url = new URL(window.location.href);
      if (next.step !== undefined) {
        if (next.step === "basics") {
          url.searchParams.delete("step");
        } else {
          url.searchParams.set("step", next.step);
        }
      }
      if (next.lang !== undefined) {
        if (next.lang === "en") {
          url.searchParams.delete("lang");
        } else {
          url.searchParams.set("lang", next.lang);
        }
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

  // Core fields
  const [slug, setSlug] = createSignal("");
  const [slugManuallyEdited, setSlugManuallyEdited] = createSignal(false);
  const [status, setStatus] = createSignal<JourneyStatus>("draft");
  const [featured, setFeatured] = createSignal(false);
  const [sortOrder, setSortOrder] = createSignal(0);
  const [touristTypesText, setTouristTypesText] = createSignal(
    "Golfers, Cultural Travelers, Luxury Travelers",
  );
  const [coverImage, setCoverImage] = createSignal<MediaImage | undefined>(undefined);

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

  // Repeatable items & map state
  const [stops, setStops] = createSignal<EditableStopItem[]>([]);
  const [inclusions, setInclusions] = createSignal<EditableInclusionItem[]>([]);
  const [mapConfig, setMapConfig] = createSignal<JourneyMapConfig>(createDefaultMapConfig());
  const [mapJsonError, setMapJsonError] = createSignal<string | null>(null);
  const [selectedStopId, setSelectedStopId] = createSignal<string | null>(null);

  // Submission & delete state
  const [submitting, setSubmitting] = createSignal(false);
  const [deleting, setDeleting] = createSignal(false);
  const [confirmDelete, setConfirmDelete] = createSignal(false);
  const [formError, setFormError] = createSignal<string | null>(null);
  const [formSuccess, setFormSuccess] = createSignal<string | null>(null);

  const isEditMode = createMemo(() => props.mode === "edit");

  const plainStops = createMemo<readonly JourneyStop[]>(() => stops().map((item) => item.value()));
  const plainInclusions = createMemo<readonly JourneyInclusion[]>(() =>
    inclusions().map((item) => item.value()),
  );

  const localeCompleteness = createMemo(() =>
    computeLocaleCompleteness({
      localizedFields: localizedFields(),
      stops: plainStops(),
      inclusions: plainInclusions(),
    }),
  );

  const activeLocaleLabel = createMemo(
    () => LOCALE_TABS.find((tab) => tab.locale === activeLocale())?.label ?? "EN",
  );

  const currentStepIndex = createMemo(() =>
    EDITOR_STEPS.findIndex((step) => step.id === activeStep()),
  );

  const prevStep = createMemo(() => {
    const idx = currentStepIndex();
    return idx > 0 ? EDITOR_STEPS[idx - 1] : undefined;
  });

  const nextStep = createMemo(() => {
    const idx = currentStepIndex();
    return idx >= 0 && idx < EDITOR_STEPS.length - 1 ? EDITOR_STEPS[idx + 1] : undefined;
  });

  const scrollEditorToTop = (): void => {
    if (typeof window === "undefined") {
      return;
    }
    const prefersReducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const behavior: ScrollBehavior = prefersReducedMotion ? "auto" : "smooth";

    if (toolbarRef && typeof toolbarRef.scrollIntoView === "function") {
      toolbarRef.scrollIntoView({ behavior, block: "start" });
    } else if (!toolbarRef && typeof window.scrollTo === "function") {
      try {
        window.scrollTo({ top: 0, behavior });
      } catch {
        // Ignore non-browser test environments that do not implement scrollTo.
      }
    }
  };

  const navigateToStep = (stepId: EditorStepId, focusTab = false): void => {
    setActiveStep(stepId);
    syncEditorUrlParams({ step: stepId });
    if (focusTab) {
      stepTabRefs.get(stepId)?.focus();
    } else {
      scrollEditorToTop();
    }
  };

  const selectLocale = (locale: Locale, focusTab = false): void => {
    setActiveLocale(locale);
    syncEditorUrlParams({ lang: locale });
    if (focusTab) {
      localeTabRefs.get(locale)?.focus();
    }
  };

  const handleStepKeyDown = (index: number, event: KeyboardEvent): void => {
    let nextIndex: number | undefined;
    if (event.key === "ArrowRight") {
      nextIndex = (index + 1) % EDITOR_STEPS.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (index - 1 + EDITOR_STEPS.length) % EDITOR_STEPS.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = EDITOR_STEPS.length - 1;
    }

    if (nextIndex !== undefined) {
      event.preventDefault();
      const target = EDITOR_STEPS[nextIndex];
      if (target) {
        navigateToStep(target.id, true);
      }
    }
  };

  const handleLocaleKeyDown = (index: number, event: KeyboardEvent): void => {
    let nextIndex: number | undefined;
    if (event.key === "ArrowRight") {
      nextIndex = (index + 1) % LOCALE_TABS.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (index - 1 + LOCALE_TABS.length) % LOCALE_TABS.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = LOCALE_TABS.length - 1;
    }

    if (nextIndex !== undefined) {
      event.preventDefault();
      const target = LOCALE_TABS[nextIndex];
      if (target) {
        selectLocale(target.locale, true);
      }
    }
  };

  const previewJourney = createMemo<Journey>(() => {
    const fields = localizedFields();
    const touristTypes = touristTypesText()
      .split(",")
      .map((entry) => entry.trim())
      .filter(Boolean);

    return {
      slug: slug().trim() || "preview-journey",
      status: status(),
      featured: featured(),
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
      stops: plainStops(),
      inclusions: plainInclusions(),
      map: mapConfig(),
      ...(coverImage() !== undefined ? { coverImage: coverImage()! } : {}),
    };
  });

  createEffect(
    () => props.initialJourney,
    (journey) => {
      if (!journey) {
        return;
      }

      setSlug(journey.slug);
      setSlugManuallyEdited(true);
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
      const initialStopItems = journey.stops.map((stop) => makeStopItem(stop));
      setStops(initialStopItems);
      setSelectedStopId(journey.stops[0]?.id ?? null);
      setInclusions(journey.inclusions.map((inclusion) => makeInclusionItem(inclusion)));
      setMapConfig(journey.map);
      setCoverImage(journey.coverImage ?? undefined);
      setMapJsonError(null);
      setConfirmDelete(false);
      setConfirmRemoveStopKey(null);
      setConfirmRemoveInclusionKey(null);
      setIsDirty(false);
    },
  );

  const getLocalizedField = (field: LocalizedJourneyField): string =>
    localizedFields()[field][activeLocale()];

  const updateLocalizedField = (field: LocalizedJourneyField, value: string): void => {
    const locale = activeLocale();
    setIsDirty(true);
    setLocalizedFields((prev) => ({
      ...prev,
      [field]: {
        ...prev[field],
        [locale]: value,
      },
    }));

    if (field === "title" && locale === "en" && !isEditMode() && !slugManuallyEdited()) {
      setSlug(slugify(value));
    }
  };

  const renumberStops = (items: readonly EditableStopItem[]): void => {
    for (let index = 0; index < items.length; index += 1) {
      const item = items[index]!;
      const padded = formatChapterNumber(index);
      item.setValue((prev) => ({
        ...prev,
        number: {
          en: isAutoChapterNumber(prev.number.en) ? padded : prev.number.en,
          "zh-Hans": isAutoChapterNumber(prev.number["zh-Hans"]) ? padded : prev.number["zh-Hans"],
          "zh-Hant": isAutoChapterNumber(prev.number["zh-Hant"]) ? padded : prev.number["zh-Hant"],
        },
      }));
    }
  };

  const syncMapToItems = (items: readonly EditableStopItem[], baseMap?: JourneyMapConfig): void => {
    const currentStops = items.map((item) => item.value());
    setMapConfig((prev) => syncMapConfigWithStops(currentStops, baseMap ?? prev));
  };

  const updateStopId = (item: EditableStopItem, nextId: string): void => {
    const oldId = item.value().id;
    item.setValue((prev) => ({ ...prev, id: nextId }));

    if (selectedStopId() === oldId) {
      setSelectedStopId(nextId);
    }

    const currentMap = mapConfig();
    const renamedStops = [];
    for (const mapStop of currentMap.stops) {
      renamedStops.push(
        mapStop.stopId === oldId
          ? {
              stopId: nextId,
              x: mapStop.x,
              y: mapStop.y,
              labelX: mapStop.labelX,
              labelY: mapStop.labelY,
              labelAnchor: mapStop.labelAnchor,
              progress: mapStop.progress,
            }
          : mapStop,
      );
    }
    const renamedMap: JourneyMapConfig = {
      ...currentMap,
      stops: renamedStops,
    };
    syncMapToItems(stops(), renamedMap);
  };

  const updateStopLocalizedField = (
    item: EditableStopItem,
    field: LocalizedStopField,
    value: string,
  ): void => {
    const locale = activeLocale();
    setIsDirty(true);
    item.setValue((prev) => ({
      ...prev,
      [field]: {
        ...prev[field],
        [locale]: value,
      },
    }));
  };

  const updateStopImage = (item: EditableStopItem, image: MediaImage | undefined): void => {
    setIsDirty(true);
    item.setValue((prev) => {
      if (!image) {
        const { image: _removed, ...rest } = prev;
        return rest;
      }
      return { ...prev, image };
    });
  };

  const handleAddStop = (): void => {
    setIsDirty(true);
    let addedId = "";
    let nextPlain: JourneyStop[] = [];
    setStops((prevItems) => {
      const existingIds = new Set(prevItems.map((item) => item.value().id));
      addedId = ensureUniqueId(`stop-${prevItems.length + 1}`, existingIds, "stop");
      const newItem = makeStopItem(createEmptyStop(addedId, prevItems.length));
      const nextItems = [...prevItems, newItem];
      nextPlain = nextItems.map((item) => item.value());
      return nextItems;
    });
    setMapConfig((prev) => syncMapConfigWithStops(nextPlain, prev));
    setSelectedStopId(addedId);
  };

  const handleAddStopAt = (x: number, y: number): void => {
    let addedId = "";
    let nextPlain: JourneyStop[] = [];
    setStops((prevItems) => {
      const existingIds = new Set(prevItems.map((item) => item.value().id));
      addedId = ensureUniqueId(`stop-${prevItems.length + 1}`, existingIds, "stop");
      const newItem = makeStopItem(createEmptyStop(addedId, prevItems.length));
      const nextItems = [...prevItems, newItem];
      nextPlain = nextItems.map((item) => item.value());
      return nextItems;
    });

    const clamped = clampMapPoint(x, y);
    const label = computeLabelPlacement(clamped.x, clamped.y, clamped.x > 300 ? "left" : "right");
    setMapConfig((prevMap) => {
      const mapWithPin: JourneyMapConfig = {
        ...prevMap,
        stops: [
          ...prevMap.stops,
          {
            stopId: addedId,
            x: clamped.x,
            y: clamped.y,
            labelX: label.labelX,
            labelY: label.labelY,
            labelAnchor: label.labelAnchor,
            progress: 100,
          },
        ],
      };
      return syncMapConfigWithStops(nextPlain, mapWithPin);
    });
    setSelectedStopId(addedId);
  };

  const handleMoveStop = (index: number, direction: -1 | 1): void => {
    let nextPlain: JourneyStop[] = [];
    setStops((prevItems) => {
      const nextItems = moveItem(prevItems, index, direction);
      renumberStops(nextItems);
      nextPlain = nextItems.map((item) => item.value());
      return nextItems;
    });
    setMapConfig((prev) => syncMapConfigWithStops(nextPlain, prev));
  };

  const handleRemoveStop = (key: number): void => {
    setIsDirty(true);
    setConfirmRemoveStopKey(null);
    let removedId: string | null = null;
    let firstRemainingId: string | null = null;
    let nextPlain: JourneyStop[] = [];
    setStops((prevItems) => {
      const removed = prevItems.find((item) => item.key === key);
      removedId = removed ? removed.value().id : null;
      const nextItems = prevItems.filter((item) => item.key !== key);
      renumberStops(nextItems);
      firstRemainingId = nextItems[0]?.value().id ?? null;
      nextPlain = nextItems.map((item) => item.value());
      return nextItems;
    });
    setMapConfig((prev) => syncMapConfigWithStops(nextPlain, prev));

    if (removedId && selectedStopId() === removedId) {
      setSelectedStopId(firstRemainingId);
    }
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

  const handleAddInclusion = (starter?: (typeof INCLUSION_STARTERS)[number]): void => {
    setInclusions((prev) => {
      const existingIds = new Set(prev.map((item) => item.value().id));
      const baseId = starter ? starter.id : `inclusion-${prev.length + 1}`;
      const uniqueId = ensureUniqueId(baseId, existingIds, "inclusion");
      return [...prev, makeInclusionItem(createEmptyInclusion(uniqueId, starter?.title))];
    });
  };

  const handleMoveInclusion = (index: number, direction: -1 | 1): void => {
    setInclusions((prev) => moveItem(prev, index, direction));
  };

  const handleRemoveInclusion = (key: number): void => {
    setIsDirty(true);
    setConfirmRemoveInclusionKey(null);
    setInclusions((prev) => prev.filter((item) => item.key !== key));
  };

  const handleSubmit = async (event: SubmitEvent) => {
    event.preventDefault();
    if (submitting()) {
      return;
    }

    setFormError(null);
    setFormSuccess(null);

    const fields = localizedFields();
    const resolvedSlug = slug().trim() || (!isEditMode() ? slugify(fields.title.en) : "");
    if (!resolvedSlug) {
      setFormError("Journey slug is required. Enter an English title or set a custom slug.");
      if (activeStep() !== "basics") {
        setActiveStep("basics");
      }
      if (activeLocale() !== "en") {
        setActiveLocale("en");
      }
      queueMicrotask(() => {
        (titleInputRef ?? slugInputRef)?.focus();
      });
      return;
    }
    if (!slug().trim() && resolvedSlug) {
      setSlug(resolvedSlug);
    }

    const currentJsonError = mapJsonError();
    if (currentJsonError) {
      setFormError(currentJsonError);
      if (activeStep() !== "route") {
        setActiveStep("route");
      }
      queueMicrotask(() => {
        document.getElementById("journey-map-json")?.focus();
      });
      return;
    }

    const currentStatus = status();
    if (currentStatus === "draft") {
      const hasAnyTitle = SUPPORTED_LOCALES.some((loc) => fields.title[loc].trim().length > 0);
      if (!hasAnyTitle) {
        setFormError("Please enter a title in at least one language before saving a draft.");
        if (activeStep() !== "basics") {
          setActiveStep("basics");
        }
        queueMicrotask(() => {
          titleInputRef?.focus();
        });
        return;
      }
    } else {
      const missingTabs = LOCALE_TABS.filter((tab) => fields.title[tab.locale].trim().length === 0);
      if (missingTabs.length > 0) {
        setFormError(
          `Cannot save as “${currentStatus}”: missing title for ${missingTabs.map((tab) => tab.label).join(", ")}.`,
        );
        const firstMissing = missingTabs[0];
        if (firstMissing) {
          setActiveLocale(firstMissing.locale);
        }
        if (activeStep() !== "basics") {
          setActiveStep("basics");
        }
        queueMicrotask(() => {
          titleInputRef?.focus();
        });
        return;
      }
    }

    const touristTypes = touristTypesText()
      .split(",")
      .map((entry) => entry.trim())
      .filter(Boolean);

    const payload = {
      slug: resolvedSlug,
      status: currentStatus,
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
      stops: plainStops(),
      inclusions: plainInclusions(),
      map: mapConfig(),
      coverImage: coverImage() ?? null,
    };

    setSubmitting(true);

    try {
      const endpoint = isEditMode()
        ? `/api/admin/journeys/${encodeURIComponent(resolvedSlug)}`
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
      const savedSlug = data.journey?.slug ?? resolvedSlug;
      setIsDirty(false);
      setFormSuccess(
        isEditMode() ? "Journey changes saved." : `Journey “${savedSlug}” created successfully.`,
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

      setIsDirty(false);
      setConfirmDelete(false);
      props.onDeleted?.();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Unable to delete journey.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <form class="admin-editor" novalidate onSubmit={(event) => void handleSubmit(event)}>
      {/* Sticky Stepper & Locale Toolbar */}
      <div
        ref={(el) => {
          toolbarRef = el;
        }}
        class="admin-editor-toolbar"
      >
        <div class="admin-stepper" role="tablist" aria-label="Journey editor steps">
          <For each={EDITOR_STEPS}>
            {(step, index) => {
              const isActive = () => activeStep() === step.id;
              return (
                <button
                  ref={(el) => {
                    stepTabRefs.set(step.id, el);
                  }}
                  type="button"
                  role="tab"
                  id={`editor-step-tab-${step.id}`}
                  aria-selected={isActive() ? "true" : "false"}
                  aria-controls={`editor-step-panel-${step.id}`}
                  tabindex={isActive() ? 0 : -1}
                  class={isActive() ? "admin-step-btn admin-step-btn--active" : "admin-step-btn"}
                  onClick={() => navigateToStep(step.id)}
                  onKeyDown={(event) => handleStepKeyDown(index(), event)}
                >
                  <span class="admin-step-btn__num">{step.number}.</span>
                  <span>{step.label}</span>
                </button>
              );
            }}
          </For>
        </div>

        <div class="admin-tabs" role="tablist" aria-label="Content language">
          <For each={LOCALE_TABS}>
            {(tab, index) => {
              const isSelected = () => activeLocale() === tab.locale;
              const stats = () => localeCompleteness()[tab.locale];
              return (
                <button
                  ref={(el) => {
                    localeTabRefs.set(tab.locale, el);
                  }}
                  type="button"
                  role="tab"
                  id={`locale-tab-${tab.locale}`}
                  aria-selected={isSelected() ? "true" : "false"}
                  aria-controls={`editor-step-panel-${activeStep()}`}
                  tabindex={isSelected() ? 0 : -1}
                  class={isSelected() ? "admin-tab admin-tab--active" : "admin-tab"}
                  onClick={() => selectLocale(tab.locale)}
                  onKeyDown={(event) => handleLocaleKeyDown(index(), event)}
                >
                  <span>{tab.label}</span>
                  <span
                    class={
                      stats().hasTitle
                        ? "admin-locale-badge admin-locale-badge--ready"
                        : "admin-locale-badge"
                    }
                  >
                    {stats().percent}%
                  </span>
                </button>
              );
            }}
          </For>
        </div>
      </div>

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

      {/* Step 1: Basics */}
      <Show when={activeStep() === "basics"}>
        <div id="editor-step-panel-basics" role="tabpanel" aria-labelledby="editor-step-tab-basics">
          <fieldset class="admin-section">
            <div class="admin-section__header">
              <div>
                <legend class="admin-section__title">Step 1: Basics</legend>
                <p class="admin-section__subtitle">
                  Editing core journey details for <strong>{activeLocaleLabel()}</strong> (
                  {activeLocale()}).
                </p>
              </div>
            </div>

            <div class="admin-form-grid">
              <div class="admin-field admin-field--full">
                <label class="admin-label" for="journey-title">
                  Title ({activeLocaleLabel()})
                </label>
                <input
                  ref={(el) => {
                    titleInputRef = el;
                  }}
                  id="journey-title"
                  name="title"
                  type="text"
                  autocomplete="off"
                  class="admin-input"
                  placeholder="e.g. Across Iberia…"
                  value={getLocalizedField("title")}
                  onInput={(event) => updateLocalizedField("title", event.currentTarget.value)}
                />
                <div class="admin-slug-pill">
                  <span class="admin-hint">URL:</span>
                  <code translate="no">/journeys/{slug() || "your-journey-slug"}</code>
                </div>
              </div>

              <div class="admin-field admin-field--full">
                <label class="admin-label" for="journey-subtitle">
                  Subtitle ({activeLocaleLabel()})
                </label>
                <input
                  id="journey-subtitle"
                  name="subtitle"
                  type="text"
                  autocomplete="off"
                  class="admin-input"
                  placeholder="A concise editorial subtitle…"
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
                  name="region"
                  type="text"
                  autocomplete="off"
                  class="admin-input"
                  placeholder="e.g. Portugal & Spain…"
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
                  name="duration"
                  type="text"
                  autocomplete="off"
                  class="admin-input"
                  placeholder="e.g. 10–14 Nights…"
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
                  name="season"
                  type="text"
                  autocomplete="off"
                  class="admin-input"
                  placeholder="e.g. Spring & Autumn…"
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
                  name="groupSize"
                  type="text"
                  autocomplete="off"
                  class="admin-input"
                  placeholder="e.g. 2–8 Guests…"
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
                  name="summary"
                  autocomplete="off"
                  class="admin-textarea"
                  rows={3}
                  placeholder="Editorial overview shown on the journey detail page and cards…"
                  value={getLocalizedField("summary")}
                  onInput={(event) => updateLocalizedField("summary", event.currentTarget.value)}
                />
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

              <div class="admin-field admin-field--full">
                <ImageUploadField
                  label="Cover Image"
                  description="Primary editorial photograph displayed on journey cards and the tour detail header."
                  value={coverImage()}
                  onChange={setCoverImage}
                  allowAltText
                  disabled={submitting() || deleting()}
                />
              </div>
            </div>

            <details class="admin-advanced-panel">
              <summary class="admin-advanced-panel__summary">Advanced Settings</summary>
              <div class="admin-advanced-panel__body">
                <div class="admin-form-grid">
                  <div class="admin-field">
                    <label class="admin-field" for="journey-slug">
                      <span class="admin-label">Slug</span>
                      <input
                        ref={(el) => {
                          slugInputRef = el;
                        }}
                        id="journey-slug"
                        name="slug"
                        type="text"
                        spellcheck={false}
                        autocomplete="off"
                        class="admin-input"
                        required
                        disabled={isEditMode()}
                        placeholder="across-iberia…"
                        value={slug()}
                        onInput={(event) => {
                          setIsDirty(true);
                          setSlugManuallyEdited(true);
                          setSlug(event.currentTarget.value);
                        }}
                      />
                    </label>
                    <span class="admin-hint">
                      {isEditMode()
                        ? "Slug cannot be changed after creation."
                        : "Auto-generated from English title; edit to override."}
                    </span>
                  </div>

                  <div class="admin-field">
                    <label class="admin-label" for="journey-eyebrow">
                      Eyebrow ({activeLocaleLabel()})
                    </label>
                    <input
                      id="journey-eyebrow"
                      name="eyebrow"
                      type="text"
                      autocomplete="off"
                      class="admin-input"
                      placeholder="e.g. Signature Journey…"
                      value={getLocalizedField("eyebrow")}
                      onInput={(event) =>
                        updateLocalizedField("eyebrow", event.currentTarget.value)
                      }
                    />
                  </div>

                  <label class="admin-field" for="journey-sort-order">
                    <span class="admin-label">Sort Order</span>
                    <input
                      id="journey-sort-order"
                      name="sortOrder"
                      type="number"
                      inputmode="numeric"
                      autocomplete="off"
                      class="admin-input"
                      value={sortOrder()}
                      onInput={(event) => {
                        setIsDirty(true);
                        setSortOrder(Number(event.currentTarget.value));
                      }}
                    />
                  </label>

                  <label class="admin-field admin-field--full" for="journey-tourist-types">
                    <span class="admin-label">Tourist Types (comma-separated)</span>
                    <input
                      id="journey-tourist-types"
                      name="touristTypes"
                      type="text"
                      autocomplete="off"
                      class="admin-input"
                      placeholder="Golfers, Cultural Travelers, Luxury Travelers…"
                      value={touristTypesText()}
                      onInput={(event) => {
                        setIsDirty(true);
                        setTouristTypesText(event.currentTarget.value);
                      }}
                    />
                  </label>
                </div>
              </div>
            </details>
          </fieldset>
        </div>
      </Show>

      {/* Step 2: Route & Map */}
      <Show when={activeStep() === "route"}>
        <div
          id="editor-step-panel-route"
          role="tabpanel"
          aria-labelledby="editor-step-tab-route"
          class="admin-route-workspace"
        >
          <section class="admin-section" aria-label="Visual Route Map Builder">
            <div class="admin-section__header">
              <div>
                <h2 class="admin-section__title">Visual Route Map</h2>
                <p class="admin-section__subtitle">
                  Choose a regional silhouette, drag stop pins, or click the map to add chapters.
                </p>
              </div>
            </div>

            <RouteMapBuilder
              mapConfig={mapConfig()}
              stops={plainStops()}
              activeLocale={activeLocale()}
              selectedStopId={selectedStopId()}
              onSelectStop={setSelectedStopId}
              onChangeMapConfig={setMapConfig}
              onAddStopAt={handleAddStopAt}
              onJsonValidationChange={setMapJsonError}
            />
          </section>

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
                <p class="admin-empty">
                  No stops added yet. Click &ldquo;Add Stop&rdquo; or use &ldquo;Click map to add
                  stop&rdquo; to drop your first chapter.
                </p>
              }
            >
              <div class="admin-repeater">
                <For each={stops()}>
                  {(item, index) => {
                    const isSelected = () => selectedStopId() === item.value().id;
                    const stopTitleDisplay = () =>
                      item.value().title[activeLocale()].trim() ||
                      item.value().title.en.trim() ||
                      item.value().id ||
                      "Untitled";

                    return (
                      <fieldset
                        id={`stop-card-${item.value().id}`}
                        class={
                          isSelected()
                            ? "admin-repeater-item admin-stop-card admin-stop-card--selected"
                            : "admin-repeater-item admin-stop-card"
                        }
                      >
                        <div class="admin-repeater-item__header">
                          <legend class="admin-repeater-item__legend">
                            <button
                              type="button"
                              class="admin-stop-card__select-btn"
                              aria-pressed={isSelected() ? "true" : "false"}
                              onClick={() => setSelectedStopId(item.value().id)}
                            >
                              <span class="admin-stop-card__num">
                                {item.value().number[activeLocale()] ||
                                  formatChapterNumber(index())}
                              </span>
                              <span>{stopTitleDisplay()}</span>
                            </button>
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
                            <Show
                              when={confirmRemoveStopKey() === item.key}
                              fallback={
                                <button
                                  type="button"
                                  class="admin-btn admin-btn--danger admin-btn--sm"
                                  onClick={() => setConfirmRemoveStopKey(item.key)}
                                >
                                  Remove
                                </button>
                              }
                            >
                              <fieldset
                                class="admin-confirm"
                                aria-label={`Confirm removing stop ${stopTitleDisplay()}`}
                              >
                                <span>Remove stop?</span>
                                <button
                                  type="button"
                                  class="admin-btn admin-btn--danger admin-btn--sm"
                                  onClick={() => handleRemoveStop(item.key)}
                                >
                                  Confirm Remove
                                </button>
                                <button
                                  type="button"
                                  class="admin-btn admin-btn--secondary admin-btn--sm"
                                  onClick={() => setConfirmRemoveStopKey(null)}
                                >
                                  Cancel
                                </button>
                              </fieldset>
                            </Show>
                          </div>
                        </div>

                        <div class="admin-form-grid">
                          <div class="admin-field">
                            <label class="admin-label" for={`stop-${item.key}-title`}>
                              Title ({activeLocaleLabel()})
                            </label>
                            <input
                              id={`stop-${item.key}-title`}
                              name={`stop-${item.key}-title`}
                              type="text"
                              autocomplete="off"
                              class="admin-input"
                              value={item.value().title[activeLocale()]}
                              onFocus={() => setSelectedStopId(item.value().id)}
                              onInput={(event) =>
                                updateStopLocalizedField(item, "title", event.currentTarget.value)
                              }
                            />
                          </div>

                          <div class="admin-field">
                            <label class="admin-label" for={`stop-${item.key}-region`}>
                              Region ({activeLocaleLabel()})
                            </label>
                            <input
                              id={`stop-${item.key}-region`}
                              name={`stop-${item.key}-region`}
                              type="text"
                              autocomplete="off"
                              class="admin-input"
                              value={item.value().region[activeLocale()]}
                              onFocus={() => setSelectedStopId(item.value().id)}
                              onInput={(event) =>
                                updateStopLocalizedField(item, "region", event.currentTarget.value)
                              }
                            />
                          </div>

                          <div class="admin-field admin-field--full">
                            <label class="admin-label" for={`stop-${item.key}-summary`}>
                              Summary ({activeLocaleLabel()})
                            </label>
                            <textarea
                              id={`stop-${item.key}-summary`}
                              name={`stop-${item.key}-summary`}
                              autocomplete="off"
                              class="admin-textarea"
                              rows={2}
                              value={item.value().summary[activeLocale()]}
                              onFocus={() => setSelectedStopId(item.value().id)}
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
                              name={`stop-${item.key}-golf`}
                              autocomplete="off"
                              class="admin-textarea"
                              rows={2}
                              value={item.value().golf[activeLocale()]}
                              onFocus={() => setSelectedStopId(item.value().id)}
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
                              name={`stop-${item.key}-culture`}
                              autocomplete="off"
                              class="admin-textarea"
                              rows={2}
                              value={item.value().culture[activeLocale()]}
                              onFocus={() => setSelectedStopId(item.value().id)}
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
                              name={`stop-${item.key}-stay`}
                              autocomplete="off"
                              class="admin-textarea"
                              rows={2}
                              value={item.value().stay[activeLocale()]}
                              onFocus={() => setSelectedStopId(item.value().id)}
                              onInput={(event) =>
                                updateStopLocalizedField(item, "stay", event.currentTarget.value)
                              }
                            />
                          </div>

                          <div class="admin-field admin-field--full">
                            <ImageUploadField
                              label="Stop Image"
                              description="Optional chapter photograph displayed alongside this stop."
                              value={item.value().image}
                              onChange={(next) => updateStopImage(item, next)}
                              allowAltText
                              disabled={submitting() || deleting()}
                            />
                          </div>
                        </div>

                        <details class="admin-advanced-panel admin-advanced-panel--compact">
                          <summary class="admin-advanced-panel__summary">
                            Stop ID &amp; Chapter Number
                          </summary>
                          <div class="admin-advanced-panel__body">
                            <div class="admin-form-grid">
                              <label class="admin-field" for={`stop-${item.key}-id`}>
                                <span class="admin-label">Stop ID</span>
                                <input
                                  id={`stop-${item.key}-id`}
                                  name={`stop-${item.key}-id`}
                                  type="text"
                                  spellcheck={false}
                                  autocomplete="off"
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
                                  name={`stop-${item.key}-number`}
                                  type="text"
                                  autocomplete="off"
                                  class="admin-input"
                                  value={item.value().number[activeLocale()]}
                                  onInput={(event) =>
                                    updateStopLocalizedField(
                                      item,
                                      "number",
                                      event.currentTarget.value,
                                    )
                                  }
                                />
                              </div>
                            </div>
                          </div>
                        </details>
                      </fieldset>
                    );
                  }}
                </For>
              </div>
            </Show>
          </fieldset>
        </div>
      </Show>

      {/* Step 3: Inclusions */}
      <Show when={activeStep() === "inclusions"}>
        <div
          id="editor-step-panel-inclusions"
          role="tabpanel"
          aria-labelledby="editor-step-tab-inclusions"
        >
          <fieldset class="admin-section">
            <div class="admin-section__header">
              <div>
                <legend class="admin-section__title">
                  Step 3: Inclusions ({inclusions().length})
                </legend>
                <p class="admin-section__subtitle">
                  Editing inclusion copy for <strong>{activeLocaleLabel()}</strong> (
                  {activeLocale()}
                  ).
                </p>
              </div>

              <button
                type="button"
                class="admin-btn admin-btn--secondary admin-btn--sm"
                onClick={() => handleAddInclusion()}
              >
                Add Inclusion
              </button>
            </div>

            <fieldset class="admin-quick-adds" aria-label="Quick-add starter inclusions">
              <span class="admin-label">Quick Add:</span>
              <For each={INCLUSION_STARTERS}>
                {(starter) => (
                  <button
                    type="button"
                    class="admin-btn admin-btn--ghost admin-btn--sm"
                    onClick={() => handleAddInclusion(starter)}
                  >
                    + {starter.label}
                  </button>
                )}
              </For>
            </fieldset>

            <Show
              when={inclusions().length > 0}
              fallback={
                <p class="admin-empty">
                  No inclusions added yet. Use a Quick Add starter above or click &ldquo;Add
                  Inclusion&rdquo;.
                </p>
              }
            >
              <div class="admin-repeater">
                <For each={inclusions()}>
                  {(item, index) => (
                    <fieldset class="admin-repeater-item">
                      <div class="admin-repeater-item__header">
                        <legend class="admin-repeater-item__legend">
                          Inclusion {index() + 1}:{" "}
                          {item.value().title[activeLocale()].trim() ||
                            item.value().title.en.trim() ||
                            item.value().id ||
                            "Untitled"}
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
                          <Show
                            when={confirmRemoveInclusionKey() === item.key}
                            fallback={
                              <button
                                type="button"
                                class="admin-btn admin-btn--danger admin-btn--sm"
                                onClick={() => setConfirmRemoveInclusionKey(item.key)}
                              >
                                Remove
                              </button>
                            }
                          >
                            <fieldset
                              class="admin-confirm"
                              aria-label={`Confirm removing inclusion ${index() + 1}`}
                            >
                              <span>Remove?</span>
                              <button
                                type="button"
                                class="admin-btn admin-btn--danger admin-btn--sm"
                                onClick={() => handleRemoveInclusion(item.key)}
                              >
                                Confirm Remove
                              </button>
                              <button
                                type="button"
                                class="admin-btn admin-btn--secondary admin-btn--sm"
                                onClick={() => setConfirmRemoveInclusionKey(null)}
                              >
                                Cancel
                              </button>
                            </fieldset>
                          </Show>
                        </div>
                      </div>

                      <div class="admin-form-grid">
                        <div class="admin-field admin-field--full">
                          <label class="admin-label" for={`inclusion-${item.key}-title`}>
                            Title ({activeLocaleLabel()})
                          </label>
                          <input
                            id={`inclusion-${item.key}-title`}
                            name={`inclusion-${item.key}-title`}
                            type="text"
                            autocomplete="off"
                            class="admin-input"
                            value={item.value().title[activeLocale()]}
                            onInput={(event) =>
                              updateInclusionLocalizedField(
                                item,
                                "title",
                                event.currentTarget.value,
                              )
                            }
                          />
                        </div>

                        <div class="admin-field admin-field--full">
                          <label class="admin-label" for={`inclusion-${item.key}-body`}>
                            Description ({activeLocaleLabel()})
                          </label>
                          <textarea
                            id={`inclusion-${item.key}-body`}
                            name={`inclusion-${item.key}-body`}
                            autocomplete="off"
                            class="admin-textarea"
                            rows={2}
                            value={item.value().body[activeLocale()]}
                            onInput={(event) =>
                              updateInclusionLocalizedField(item, "body", event.currentTarget.value)
                            }
                          />
                        </div>
                      </div>

                      <details class="admin-advanced-panel admin-advanced-panel--compact">
                        <summary class="admin-advanced-panel__summary">Inclusion ID</summary>
                        <div class="admin-advanced-panel__body">
                          <label class="admin-field" for={`inclusion-${item.key}-id`}>
                            <span class="admin-label">Inclusion ID</span>
                            <input
                              id={`inclusion-${item.key}-id`}
                              name={`inclusion-${item.key}-id`}
                              type="text"
                              spellcheck={false}
                              autocomplete="off"
                              class="admin-input"
                              value={item.value().id}
                              onInput={(event) =>
                                updateInclusionId(item, event.currentTarget.value)
                              }
                            />
                          </label>
                        </div>
                      </details>
                    </fieldset>
                  )}
                </For>
              </div>
            </Show>
          </fieldset>
        </div>
      </Show>

      {/* Step 4: SEO & Publish */}
      <Show when={activeStep() === "publish"}>
        <div
          id="editor-step-panel-publish"
          role="tabpanel"
          aria-labelledby="editor-step-tab-publish"
          class="admin-publish-stack"
        >
          {/* SEO & Map Section Copy */}
          <fieldset class="admin-section">
            <div class="admin-section__header">
              <div>
                <legend class="admin-section__title">Step 4: SEO &amp; Map Copy</legend>
                <p class="admin-section__subtitle">
                  Metadata and route map framing for <strong>{activeLocaleLabel()}</strong> (
                  {activeLocale()}).
                </p>
              </div>
            </div>

            <div class="admin-form-grid">
              <div class="admin-field">
                <label class="admin-label" for="journey-meta-title">
                  SEO Meta Title ({activeLocaleLabel()})
                </label>
                <input
                  id="journey-meta-title"
                  name="metaTitle"
                  type="text"
                  autocomplete="off"
                  class="admin-input"
                  placeholder={getLocalizedField("title") || "Journey Title — Albatross Society…"}
                  value={getLocalizedField("metaTitle")}
                  onInput={(event) => updateLocalizedField("metaTitle", event.currentTarget.value)}
                />
              </div>

              <div class="admin-field">
                <label class="admin-label" for="journey-map-eyebrow">
                  Map Eyebrow ({activeLocaleLabel()})
                </label>
                <input
                  id="journey-map-eyebrow"
                  name="mapEyebrow"
                  type="text"
                  autocomplete="off"
                  class="admin-input"
                  placeholder="Interactive Route…"
                  value={getLocalizedField("mapEyebrow")}
                  onInput={(event) => updateLocalizedField("mapEyebrow", event.currentTarget.value)}
                />
              </div>

              <div class="admin-field admin-field--full">
                <label class="admin-label" for="journey-meta-description">
                  SEO Meta Description ({activeLocaleLabel()})
                </label>
                <textarea
                  id="journey-meta-description"
                  name="metaDescription"
                  autocomplete="off"
                  class="admin-textarea"
                  rows={2}
                  placeholder={
                    getLocalizedField("summary") ||
                    "Concise search result summary for this curated golf journey…"
                  }
                  value={getLocalizedField("metaDescription")}
                  onInput={(event) =>
                    updateLocalizedField("metaDescription", event.currentTarget.value)
                  }
                />
              </div>

              <div class="admin-field admin-field--full">
                <label class="admin-label" for="journey-map-heading">
                  Map Heading ({activeLocaleLabel()})
                </label>
                <input
                  id="journey-map-heading"
                  name="mapHeading"
                  type="text"
                  autocomplete="off"
                  class="admin-input"
                  placeholder={getLocalizedField("title") || "Explore the Route…"}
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
                  name="mapIntro"
                  autocomplete="off"
                  class="admin-textarea"
                  rows={3}
                  placeholder={
                    getLocalizedField("subtitle") ||
                    getLocalizedField("summary") ||
                    "Brief editorial introduction displayed above the interactive route map…"
                  }
                  value={getLocalizedField("mapIntro")}
                  onInput={(event) => updateLocalizedField("mapIntro", event.currentTarget.value)}
                />
              </div>
            </div>
          </fieldset>

          {/* Translation Readiness Checklist */}
          <section class="admin-section" aria-label="Translation readiness checklist">
            <div class="admin-section__header">
              <div>
                <h2 class="admin-section__title">Translation Readiness</h2>
                <p class="admin-section__subtitle">
                  Drafts can be saved with 1 language. Published and Coming Soon journeys require
                  titles in all 3 languages.
                </p>
              </div>
            </div>

            <ul class="admin-checklist">
              <For each={LOCALE_TABS}>
                {(tab) => {
                  const stats = () => localeCompleteness()[tab.locale];
                  return (
                    <li class="admin-checklist__item">
                      <div class="admin-checklist__meta">
                        <strong>{tab.label}</strong>
                        <span
                          class={
                            stats().hasTitle
                              ? "admin-badge admin-badge--published"
                              : "admin-badge admin-badge--coming-soon"
                          }
                        >
                          {stats().hasTitle ? "Title ready" : "Missing title"}
                        </span>
                        <span class="admin-hint">
                          {stats().percent}% ({stats().filled}/{stats().total} fields)
                        </span>
                      </div>

                      <button
                        type="button"
                        class="admin-btn admin-btn--secondary admin-btn--sm"
                        onClick={() => {
                          setActiveLocale(tab.locale);
                          if (!stats().hasTitle) {
                            navigateToStep("basics");
                          }
                        }}
                      >
                        {stats().hasTitle ? `Switch to ${tab.label}` : `Fill ${tab.label} Title`}
                      </button>
                    </li>
                  );
                }}
              </For>
            </ul>
          </section>

          {/* Live RouteMap Preview */}
          <section class="admin-section" aria-label="Live route map preview">
            <div class="admin-section__header">
              <div>
                <h2 class="admin-section__title">Live Route Preview ({activeLocaleLabel()})</h2>
                <p class="admin-section__subtitle">
                  Interactive preview of how guests will explore your route map and chapters.
                </p>
              </div>
            </div>

            <Show
              when={plainStops().length > 0}
              fallback={
                <p class="admin-empty">
                  Add at least one stop in Step 2 (Route &amp; Map) to preview the interactive route
                  map.
                </p>
              }
            >
              <div class="admin-preview-frame">
                <I18nProvider locale={activeLocale}>
                  <RouteMap journey={previewJourney()} />
                </I18nProvider>
              </div>
            </Show>
          </section>
        </div>
      </Show>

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

          <Show when={prevStep()}>
            {(step) => (
              <button
                type="button"
                class="admin-btn admin-btn--secondary"
                onClick={() => navigateToStep(step().id)}
              >
                Back: {step().label}
              </button>
            )}
          </Show>
        </div>

        <div class="admin-actions-bar__group">
          <Show when={nextStep()}>
            {(step) => (
              <button
                type="button"
                class="admin-btn admin-btn--secondary"
                onClick={() => navigateToStep(step().id)}
              >
                Next: {step().label}
              </button>
            )}
          </Show>

          <button
            type="submit"
            class="admin-btn admin-btn--primary"
            disabled={submitting() || deleting()}
          >
            <Show when={submitting()}>
              <span class="btn-spinner" aria-hidden="true" />
            </Show>
            <span>
              {submitting() ? "Saving…" : isEditMode() ? "Save Changes" : "Create Journey"}
            </span>
          </button>
        </div>
      </div>
    </form>
  );
}
