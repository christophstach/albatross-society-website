import { isServer } from "@solidjs/web";
import { For, Show, createEffect, createMemo, createSignal } from "solid-js";
import {
  ACROSS_IBERIA_JOURNEY,
  getLocalizedText,
  type Journey,
  type JourneyMapStop,
  type JourneyStop,
} from "../content/journeys";

const LEGACY_IBERIA_LANDMASS_PREFIX = "M 102 74 C 110 62 124 56 142 58";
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
      if (!isServer && typeof window !== "undefined") {
        const paramStop = new URLSearchParams(window.location.search).get("stop");
        if (paramStop && resolvedStops().some((entry) => entry.stop.id === paramStop)) {
          setSelectedStopId(paramStop);
          return;
        }
      }
      setSelectedStopId(undefined);
    },
  );

  const syncStopToUrl = (id: string) => {
    if (isServer || typeof window === "undefined") {
      return;
    }
    try {
      const url = new URL(window.location.href);
      const firstId = resolvedStops()[0]?.stop.id;
      if (id === firstId) {
        url.searchParams.delete("stop");
      } else {
        url.searchParams.set("stop", id);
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

  const resolvedMap = createMemo(() => {
    const map = props.journey.map;
    if (map.landmassPath.trim().startsWith(LEGACY_IBERIA_LANDMASS_PREFIX)) {
      return {
        ...map,
        landmassPath: ACROSS_IBERIA_JOURNEY.map.landmassPath,
        islandPaths: ACROSS_IBERIA_JOURNEY.map.islandPaths,
        borderPaths: ACROSS_IBERIA_JOURNEY.map.borderPaths,
      };
    }
    return map;
  });

  const activeEntry = createMemo(() => resolvedStops()[activeIndex()]);
  const activeId = createMemo(() => activeEntry()?.stop.id ?? "");
  const mapAriaLabel = createMemo(() => getLocalizedText(resolvedMap().ariaLabel, locale()));

  const selectStop = (id: string, focusTab = false) => {
    setSelectedStopId(id);
    syncStopToUrl(id);
    if (focusTab) {
      tabRefs.get(id)?.focus();
    }
  };

  const stepStop = (delta: -1 | 1) => {
    const stops = resolvedStops();
    if (stops.length === 0) {
      return;
    }
    const nextIndex = (activeIndex() + delta + stops.length) % stops.length;
    const target = stops[nextIndex];
    if (target) {
      selectStop(target.stop.id);
    }
  };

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
                <span>{getLocalizedText(entry.stop.title, locale())}</span>
              </button>
            );
          }}
        </For>
      </div>

      <div class="route-explorer__grid">
        <div class="route-explorer__map-card">
          <svg
            class="route-explorer__svg"
            viewBox={props.journey.map.viewBox}
            aria-label={mapAriaLabel()}
          >
            {/* Subtle cartographic graticule */}
            <g
              aria-hidden="true"
              stroke="currentColor"
              stroke-opacity="0.1"
              stroke-width="0.85"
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

            {/* Cartographic latitude / longitude ticks */}
            <Show when={(props.journey.map.coordinateLabels?.length ?? 0) > 0}>
              <g
                aria-hidden="true"
                fill="currentColor"
                fill-opacity="0.4"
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

            {/* Minimal print compass mark */}
            <g aria-hidden="true" transform="translate(54, 54)">
              <line
                x1="0"
                y1="-12"
                x2="0"
                y2="12"
                stroke="currentColor"
                stroke-opacity="0.35"
                stroke-width="0.9"
              />
              <line
                x1="-12"
                y1="0"
                x2="12"
                y2="0"
                stroke="currentColor"
                stroke-opacity="0.35"
                stroke-width="0.9"
              />
              <polygon points="0,-13 2.5,-4 0,-5.5 -2.5,-4" fill="currentColor" />
            </g>

            {/* Regional landmass */}
            <path
              aria-hidden="true"
              d={resolvedMap().landmassPath}
              fill="currentColor"
              fill-opacity="0.055"
              stroke="currentColor"
              stroke-opacity="0.42"
              stroke-width="1.25"
              stroke-linejoin="round"
            />

            {/* Optional islands silhouette */}
            <Show when={(resolvedMap().islandPaths?.length ?? 0) > 0}>
              <g
                aria-hidden="true"
                fill="currentColor"
                fill-opacity="0.055"
                stroke="currentColor"
                stroke-opacity="0.34"
                stroke-width="1.1"
                stroke-linejoin="round"
              >
                <For each={resolvedMap().islandPaths ?? []}>
                  {(islandPath) => <path d={islandPath} />}
                </For>
              </g>
            </Show>

            {/* Internal borders */}
            <For each={resolvedMap().borderPaths}>
              {(borderPath) => (
                <path
                  aria-hidden="true"
                  d={borderPath}
                  fill="none"
                  stroke="currentColor"
                  stroke-opacity="0.26"
                  stroke-width="0.9"
                  stroke-dasharray="2.5 3.5"
                />
              )}
            </For>

            {/* Dashed journey arc */}
            <path
              aria-hidden="true"
              d={props.journey.map.routeCurvePath}
              fill="none"
              stroke="currentColor"
              stroke-opacity="0.28"
              stroke-width="1.25"
              stroke-dasharray="4 4"
              stroke-linecap="round"
            />

            {/* Route progress trace up to the active stop */}
            <path
              aria-hidden="true"
              class="route-explorer__progress-path"
              d={props.journey.map.routeCurvePath}
              pathLength={props.journey.map.routeLength}
              fill="none"
              stroke="var(--color-accent)"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-dasharray={String(props.journey.map.routeLength)}
              stroke-dashoffset={
                props.journey.map.routeLength - (activeEntry()?.mapStop.progress ?? 0)
              }
            />

            {/* Interactive stop markers */}
            <For each={resolvedStops()}>
              {(entry, index) => {
                const isActive = () => activeId() === entry.stop.id;
                const isVisited = () => index() <= activeIndex();
                const stopNumber = () => getLocalizedText(entry.stop.number, locale());
                const stopTitle = () => getLocalizedText(entry.stop.title, locale());

                return (
                  <g>
                    <a
                      href={`?stop=${encodeURIComponent(entry.stop.id)}#route-panel-${entry.stop.id}`}
                      aria-current={isActive() ? "step" : undefined}
                      aria-label={`${stopNumber()} — ${stopTitle()}`}
                      onClick={(event) => {
                        event.preventDefault();
                        selectStop(entry.stop.id);
                      }}
                      onKeyDown={(event) => handleTabKeyDown(index(), event)}
                    >
                      <circle cx={entry.mapStop.x} cy={entry.mapStop.y} r="22" fill="transparent" />

                      <g
                        class={
                          isActive()
                            ? "route-explorer__pin-group route-explorer__pin-group--active"
                            : "route-explorer__pin-group"
                        }
                      >
                        <circle
                          class="route-explorer__halo"
                          cx={entry.mapStop.x}
                          cy={entry.mapStop.y}
                          r={10}
                          fill="none"
                          stroke={isActive() ? "var(--color-accent)" : "currentColor"}
                          stroke-opacity={isActive() ? 0.75 : isVisited() ? 0.35 : 0.18}
                          stroke-width={isActive() ? 1.25 : 0.9}
                        />

                        <circle
                          class="route-explorer__marker"
                          cx={entry.mapStop.x}
                          cy={entry.mapStop.y}
                          r={4.5}
                          fill={
                            isActive()
                              ? "var(--color-accent)"
                              : isVisited()
                                ? "currentColor"
                                : "var(--color-bg)"
                          }
                          stroke={isActive() ? "var(--color-accent)" : "currentColor"}
                          stroke-width="1.35"
                        />
                      </g>

                      <text
                        class="route-explorer__label"
                        x={entry.mapStop.labelX}
                        y={entry.mapStop.labelY}
                        text-anchor={entry.mapStop.labelAnchor}
                        fill="currentColor"
                        fill-opacity={isActive() ? 1 : 0.68}
                        font-family="var(--font-heading)"
                        font-style={isActive() ? "italic" : "normal"}
                        font-size={isActive() ? "15.5" : "13.5"}
                        font-weight="500"
                        letter-spacing="0.01em"
                      >
                        {stopTitle()}
                      </text>
                    </a>
                  </g>
                );
              }}
            </For>
          </svg>

          <Show when={resolvedStops().length > 1}>
            <div class="route-explorer__map-footer">
              <span class="route-explorer__step-counter" aria-live="polite">
                {`${String(activeIndex() + 1).padStart(2, "0")} / ${String(resolvedStops().length).padStart(2, "0")}`}
              </span>
              <div class="route-explorer__step-controls">
                <button
                  type="button"
                  class="route-explorer__step-btn"
                  aria-label={t("acrossIberia.prevStop")}
                  onClick={() => stepStop(-1)}
                >
                  <span aria-hidden="true">←</span>
                </button>
                <button
                  type="button"
                  class="route-explorer__step-btn"
                  aria-label={t("acrossIberia.nextStop")}
                  onClick={() => stepStop(1)}
                >
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            </div>
          </Show>
        </div>

        <div class="route-explorer__chapters">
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
