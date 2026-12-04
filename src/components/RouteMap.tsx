import { isServer } from "@solidjs/web";
import { For, Show, createEffect, createMemo, createSignal } from "solid-js";
import {
  getLocalizedText,
  type Journey,
  type JourneyMapStop,
  type JourneyStop,
} from "../content/journeys";
import { resolveMediaSrcSet } from "../content/media";
import { useI18n } from "../i18n";
import { resolveMediaAlt } from "../lib/siteMediaStore";

export interface RouteMapProps {
  readonly journey: Journey;
}

interface ResolvedRouteStop {
  readonly stop: JourneyStop;
  readonly mapStop: JourneyMapStop;
}

const AUTO_TOUR_INTERVAL_MS = 4200;

interface StopMedia {
  readonly src: string;
  readonly srcSet?: string;
}

const FALLBACK_STOP_MEDIA: StopMedia = {
  src: "/images/iberia-fairway-morning.webp",
  srcSet: "/images/iberia-fairway-morning-sm.webp 640w, /images/iberia-fairway-morning.webp 960w",
};

const STOP_MEDIA_BY_ID: Record<string, StopMedia> = {
  lisbon: {
    src: "/images/iberia-lisbon-sintra.webp",
    srcSet: "/images/iberia-lisbon-sintra-sm.webp 640w, /images/iberia-lisbon-sintra.webp 960w",
  },
  algarve: {
    src: "/images/iberia-comporta-dunes.webp",
    srcSet: "/images/iberia-comporta-dunes-sm.webp 640w, /images/iberia-comporta-dunes.webp 960w",
  },
  andalusia: {
    src: "/images/iberia-sotogrande-courtyard.webp",
    srcSet:
      "/images/iberia-sotogrande-courtyard-sm.webp 640w, /images/iberia-sotogrande-courtyard.webp 960w",
  },
  valencia: {
    src: "/images/iberia-culture-valencia.webp",
    srcSet:
      "/images/iberia-culture-valencia-sm.webp 640w, /images/iberia-culture-valencia.webp 960w",
  },
};

function getStopMedia(stop: JourneyStop): StopMedia {
  const customUrl = stop.image?.url?.trim();
  if (customUrl) {
    const customSrcSet = resolveMediaSrcSet(stop.image);
    return {
      src: customUrl,
      ...(customSrcSet ? { srcSet: customSrcSet } : {}),
    };
  }
  return STOP_MEDIA_BY_ID[stop.id] ?? FALLBACK_STOP_MEDIA;
}

export function RouteMap(props: RouteMapProps) {
  const { locale, t, localizePath } = useI18n();
  const [selectedStopId, setSelectedStopId] = createSignal<string | undefined>(undefined);
  const [isPlaying, setIsPlaying] = createSignal(false);
  const tabRefs = new Map<string, HTMLButtonElement>();

  const resolvedStops = createMemo<readonly ResolvedRouteStop[]>(() => {
    const mapStopsById = new Map(
      props.journey.map.stops.map((mapStop) => [mapStop.stopId, mapStop]),
    );
    return props.journey.stops.flatMap((stop) => {
      const mapStop = mapStopsById.get(stop.id);
      return mapStop ? [{ stop, mapStop }] : [];
    });
  });

  createEffect(
    () => props.journey.slug,
    () => {
      setIsPlaying(false);
      setSelectedStopId(undefined);
    },
  );

  const activeIndex = createMemo(() => {
    const stops = resolvedStops();
    const id = selectedStopId();
    if (id !== undefined) {
      const index = stops.findIndex((entry) => entry.stop.id === id);
      if (index >= 0) {
        return index;
      }
    }
    return 0;
  });

  const activeEntry = createMemo(() => resolvedStops()[activeIndex()]);
  const activeId = createMemo(() => activeEntry()?.stop.id ?? "");
  const mapAriaLabel = createMemo(() => getLocalizedText(props.journey.map.ariaLabel, locale()));
  const totalStopsFormatted = createMemo(() => String(resolvedStops().length).padStart(2, "0"));

  const selectStop = (id: string, focusTab = false) => {
    setIsPlaying(false);
    setSelectedStopId(id);
    if (focusTab) {
      tabRefs.get(id)?.focus();
    }
  };

  const togglePlayback = () => {
    const stops = resolvedStops();
    if (stops.length < 2) {
      return;
    }

    setIsPlaying((prev) => {
      const next = !prev;
      if (next) {
        const nextIdx = (activeIndex() + 1) % stops.length;
        const target = stops[nextIdx];
        if (target) {
          setSelectedStopId(target.stop.id);
        }
      }
      return next;
    });
  };

  createEffect(
    () => isPlaying(),
    (playing) => {
      if (isServer || !playing || typeof window === "undefined") {
        return;
      }

      const timer = window.setInterval(() => {
        const stops = resolvedStops();
        if (stops.length === 0) {
          return;
        }
        setSelectedStopId((current) => {
          const currentIdx = current ? stops.findIndex((entry) => entry.stop.id === current) : 0;
          const resolvedIdx = currentIdx >= 0 ? currentIdx : 0;
          const nextIdx = (resolvedIdx + 1) % stops.length;
          return stops[nextIdx]?.stop.id ?? stops[0]?.stop.id;
        });
      }, AUTO_TOUR_INTERVAL_MS);

      return () => {
        window.clearInterval(timer);
      };
    },
  );

  const handleTabKeyDown = (index: number, event: KeyboardEvent) => {
    const stops = resolvedStops();
    if (stops.length === 0) {
      return;
    }

    let nextIndex: number | undefined;

    if (event.key === "ArrowRight") {
      nextIndex = (index + 1) % stops.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (index - 1 + stops.length) % stops.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = stops.length - 1;
    }

    if (nextIndex !== undefined) {
      event.preventDefault();
      const target = stops[nextIndex];
      if (target) {
        selectStop(target.stop.id, true);
      }
    }
  };

  return (
    <div class="route-explorer">
      <div class="route-explorer__grid">
        <div class="route-explorer__map-card">
          <svg
            class="route-explorer__svg"
            viewBox={props.journey.map.viewBox}
            role="img"
            aria-label={mapAriaLabel()}
          >
            {/* Subtle cartographic graticule */}
            <g
              aria-hidden="true"
              stroke="currentColor"
              stroke-opacity="0.12"
              stroke-width="1"
              fill="none"
            >
              <line x1="24" y1="92" x2="576" y2="92" />
              <line x1="24" y1="184" x2="576" y2="184" />
              <line x1="24" y1="276" x2="576" y2="276" />
              <line x1="24" y1="368" x2="576" y2="368" />
              <line x1="120" y1="24" x2="120" y2="436" />
              <line x1="240" y1="24" x2="240" y2="436" />
              <line x1="360" y1="24" x2="360" y2="436" />
              <line x1="480" y1="24" x2="480" y2="436" />
              <rect x="24" y="24" width="552" height="412" stroke-opacity="0.18" />
            </g>

            {/* Subtle cartographic coordinate labels */}
            <Show when={(props.journey.map.coordinateLabels?.length ?? 0) > 0}>
              <g
                aria-hidden="true"
                fill="currentColor"
                fill-opacity="0.35"
                font-family="var(--font-body)"
                font-size="9"
                letter-spacing="0.08em"
              >
                <For each={props.journey.map.coordinateLabels ?? []}>
                  {(coord) => (
                    <text x={coord.x} y={coord.y} text-anchor={coord.anchor}>
                      {coord.text}
                    </text>
                  )}
                </For>
              </g>
            </Show>

            {/* Minimal compass accent */}
            <g aria-hidden="true" transform="translate(54, 54)">
              <line
                x1="0"
                y1="-14"
                x2="0"
                y2="14"
                stroke="currentColor"
                stroke-opacity="0.35"
                stroke-width="1"
              />
              <line
                x1="-14"
                y1="0"
                x2="14"
                y2="0"
                stroke="currentColor"
                stroke-opacity="0.35"
                stroke-width="1"
              />
              <polygon points="0,-14 3,-4 0,-6 -3,-4" fill="var(--color-gold)" />
              <circle cx="0" cy="0" r="2" fill="var(--color-gold)" />
            </g>

            {/* Stylized regional landmass */}
            <path
              aria-hidden="true"
              d={props.journey.map.landmassPath}
              fill="currentColor"
              fill-opacity="0.06"
              stroke="currentColor"
              stroke-opacity="0.34"
              stroke-width="1.5"
              stroke-linejoin="round"
            />

            {/* Optional islands silhouette */}
            <Show when={(props.journey.map.islandPaths?.length ?? 0) > 0}>
              <g
                aria-hidden="true"
                fill="currentColor"
                fill-opacity="0.06"
                stroke="currentColor"
                stroke-opacity="0.28"
                stroke-width="1.25"
              >
                <For each={props.journey.map.islandPaths ?? []}>
                  {(islandPath) => <path d={islandPath} />}
                </For>
              </g>
            </Show>

            {/* Subtle internal borders */}
            <For each={props.journey.map.borderPaths}>
              {(borderPath) => (
                <path
                  aria-hidden="true"
                  d={borderPath}
                  fill="none"
                  stroke="currentColor"
                  stroke-opacity="0.22"
                  stroke-width="1"
                  stroke-dasharray="3 4"
                />
              )}
            </For>

            {/* Base curved dashed journey arc */}
            <path
              aria-hidden="true"
              d={props.journey.map.routeCurvePath}
              fill="none"
              stroke="var(--color-gold)"
              stroke-opacity="0.45"
              stroke-width="1.75"
              stroke-dasharray="5 5"
              stroke-linecap="round"
            />

            {/* Animated route progress trace up to the active stop */}
            <path
              aria-hidden="true"
              class="route-explorer__progress-path"
              d={props.journey.map.routeCurvePath}
              pathLength={props.journey.map.routeLength}
              fill="none"
              stroke="var(--color-accent)"
              stroke-width="2.5"
              stroke-linecap="round"
              stroke-dasharray={String(props.journey.map.routeLength)}
              stroke-dashoffset={
                props.journey.map.routeLength - (activeEntry()?.mapStop.progress ?? 0)
              }
            />

            {/* Interactive stop markers (wrapped in <g> so Solid compiles inside SVG namespace) */}
            <For each={resolvedStops()}>
              {(entry, index) => {
                const isActive = () => activeId() === entry.stop.id;
                const isVisited = () => index() <= activeIndex();
                const stopNumber = () => getLocalizedText(entry.stop.number, locale());
                const stopTitle = () => getLocalizedText(entry.stop.title, locale());

                return (
                  <g>
                    <a
                      href={`#route-panel-${entry.stop.id}`}
                      aria-current={isActive() ? "step" : undefined}
                      aria-label={`${stopNumber()} — ${stopTitle()}`}
                      onClick={(event) => {
                        event.preventDefault();
                        selectStop(entry.stop.id);
                      }}
                    >
                      {/* Enlarged invisible hit area for comfortable pointer interaction */}
                      <circle cx={entry.mapStop.x} cy={entry.mapStop.y} r="22" fill="transparent" />

                      {/* Gentle animated pulse ring on the active stop */}
                      <Show when={isActive()}>
                        <circle
                          class="route-explorer__pulse"
                          cx={entry.mapStop.x}
                          cy={entry.mapStop.y}
                          r="14"
                          fill="none"
                          stroke="var(--color-accent)"
                          stroke-width="1.5"
                        />
                      </Show>

                      {/* Halo ring */}
                      <circle
                        class="route-explorer__halo"
                        cx={entry.mapStop.x}
                        cy={entry.mapStop.y}
                        r={isActive() ? 16 : 11}
                        fill="none"
                        stroke={isActive() ? "var(--color-accent)" : "var(--color-gold)"}
                        stroke-opacity={isActive() ? 0.85 : isVisited() ? 0.45 : 0.25}
                        stroke-width={isActive() ? 1.5 : 1}
                      />

                      {/* Marker core */}
                      <circle
                        class="route-explorer__marker"
                        cx={entry.mapStop.x}
                        cy={entry.mapStop.y}
                        r={isActive() ? 9 : 6}
                        fill={
                          isActive()
                            ? "var(--color-accent)"
                            : isVisited()
                              ? "var(--color-gold)"
                              : "var(--color-surface)"
                        }
                        stroke="var(--color-gold)"
                        stroke-width="2"
                      />

                      {/* Stop chapter label */}
                      <text
                        class="route-explorer__label"
                        x={entry.mapStop.labelX}
                        y={entry.mapStop.labelY}
                        text-anchor={entry.mapStop.labelAnchor}
                        fill="currentColor"
                        fill-opacity={isActive() ? 1 : 0.72}
                        font-family="var(--font-body)"
                        font-size={isActive() ? "12" : "11"}
                        font-weight={isActive() ? "600" : "500"}
                        letter-spacing="0.04em"
                      >
                        {`${stopNumber()} · ${stopTitle()}`}
                      </text>
                    </a>
                  </g>
                );
              }}
            </For>
          </svg>

          <div class="route-explorer__map-footer">
            <span class="route-explorer__step-counter" aria-live="polite">
              {(() => {
                const entry = activeEntry();
                return entry
                  ? `${getLocalizedText(entry.stop.number, locale())} / ${totalStopsFormatted()}`
                  : "";
              })()}
            </span>

            <button
              type="button"
              class={
                isPlaying()
                  ? "route-explorer__playback route-explorer__playback--active"
                  : "route-explorer__playback"
              }
              aria-pressed={isPlaying() ? "true" : "false"}
              onClick={togglePlayback}
            >
              <Show
                when={isPlaying()}
                fallback={
                  <svg
                    viewBox="0 0 16 16"
                    width="12"
                    height="12"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <polygon points="3,2 14,8 3,14" />
                  </svg>
                }
              >
                <svg
                  viewBox="0 0 16 16"
                  width="12"
                  height="12"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <rect x="3" y="2" width="3.5" height="12" rx="0.75" />
                  <rect x="9.5" y="2" width="3.5" height="12" rx="0.75" />
                </svg>
              </Show>
              <span>
                {isPlaying() ? t("acrossIberia.pauseRoute") : t("acrossIberia.playRoute")}
              </span>
            </button>
          </div>
        </div>

        <div class="route-explorer__chapters">
          <div class="route-explorer__tab-list" role="tablist" aria-label={mapAriaLabel()}>
            <For each={resolvedStops()}>
              {(entry, index) => {
                const isActive = () => activeId() === entry.stop.id;
                return (
                  <button
                    ref={(el) => {
                      tabRefs.set(entry.stop.id, el);
                    }}
                    id={`route-tab-${entry.stop.id}`}
                    type="button"
                    role="tab"
                    class={
                      isActive()
                        ? "route-explorer__tab route-explorer__tab--active"
                        : "route-explorer__tab"
                    }
                    aria-selected={isActive() ? "true" : "false"}
                    aria-controls={`route-panel-${entry.stop.id}`}
                    tabindex={isActive() ? 0 : -1}
                    onClick={() => selectStop(entry.stop.id)}
                    onKeyDown={(event) => handleTabKeyDown(index(), event)}
                  >
                    <span>{getLocalizedText(entry.stop.number, locale())}</span>
                    <span>{getLocalizedText(entry.stop.title, locale())}</span>
                  </button>
                );
              }}
            </For>
          </div>

          <Show when={activeEntry()}>
            {(entry) => (
              <div
                id={`route-panel-${entry().stop.id}`}
                class="route-explorer__panel"
                role="tabpanel"
                aria-labelledby={`route-tab-${entry().stop.id}`}
              >
                <Show when={activeEntry()} keyed>
                  {(current) => {
                    const media = getStopMedia(current.stop);
                    const stopTitle = () => getLocalizedText(current.stop.title, locale());
                    const stopRegion = () => getLocalizedText(current.stop.region, locale());
                    const stopAlt = () =>
                      resolveMediaAlt(
                        current.stop.image,
                        locale(),
                        `${stopTitle()} — ${stopRegion()}`,
                      );

                    return (
                      <div class="route-explorer__panel-body">
                        <div class="route-map__stop-media">
                          <img
                            class="route-map__stop-image"
                            src={media.src}
                            srcset={media.srcSet || undefined}
                            sizes={media.srcSet ? "(max-width: 64rem) 100vw, 45vw" : undefined}
                            alt={stopAlt()}
                            width={960}
                            height={720}
                            loading="lazy"
                            decoding="async"
                          />
                        </div>

                        <div class="route-explorer__chapter-num">
                          {getLocalizedText(current.stop.number, locale())}
                        </div>
                        <div class="route-explorer__chapter-region">{stopRegion()}</div>
                        <h3 class="route-explorer__chapter-title">{stopTitle()}</h3>
                        <p class="route-explorer__chapter-desc">
                          {getLocalizedText(current.stop.summary, locale())}
                        </p>

                        <dl class="route-explorer__highlights">
                          <div class="route-explorer__highlight">
                            <dt class="route-explorer__highlight-label">
                              {t("acrossIberia.golfLabel")}
                            </dt>
                            <dd class="route-explorer__highlight-value">
                              {getLocalizedText(current.stop.golf, locale())}
                            </dd>
                          </div>
                          <div class="route-explorer__highlight">
                            <dt class="route-explorer__highlight-label">
                              {t("acrossIberia.cultureLabel")}
                            </dt>
                            <dd class="route-explorer__highlight-value">
                              {getLocalizedText(current.stop.culture, locale())}
                            </dd>
                          </div>
                          <div class="route-explorer__highlight">
                            <dt class="route-explorer__highlight-label">
                              {t("acrossIberia.stayLabel")}
                            </dt>
                            <dd class="route-explorer__highlight-value">
                              {getLocalizedText(current.stop.stay, locale())}
                            </dd>
                          </div>
                        </dl>

                        <div class="route-map__stop-footer">
                          <a
                            class="text-link"
                            href={localizePath(`/inquire?journey=${props.journey.slug}`)}
                          >
                            {t("acrossIberia.inquireChapter")}
                          </a>
                        </div>
                      </div>
                    );
                  }}
                </Show>
              </div>
            )}
          </Show>
        </div>
      </div>
    </div>
  );
}
