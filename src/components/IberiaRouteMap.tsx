import { isServer } from "@solidjs/web";
import { Show, createEffect, createMemo, createSignal } from "solid-js";
import { useI18n, type TranslationKey } from "../i18n";

type StopId = "lisbon" | "algarve" | "andalusia" | "valencia";

interface RouteStop {
  readonly id: StopId;
  readonly x: number;
  readonly y: number;
  readonly labelX: number;
  readonly labelY: number;
  readonly labelAnchor: "start" | "middle" | "end";
  readonly progress: number;
  readonly numberKey: TranslationKey;
  readonly regionKey: TranslationKey;
  readonly titleKey: TranslationKey;
  readonly summaryKey: TranslationKey;
  readonly golfKey: TranslationKey;
  readonly cultureKey: TranslationKey;
  readonly stayKey: TranslationKey;
}

const ROUTE_STOPS: readonly RouteStop[] = [
  {
    id: "lisbon",
    x: 104,
    y: 248,
    labelX: 124,
    labelY: 244,
    labelAnchor: "start",
    progress: 0,
    numberKey: "acrossIberia.stops.lisbon.number",
    regionKey: "acrossIberia.stops.lisbon.region",
    titleKey: "acrossIberia.stops.lisbon.title",
    summaryKey: "acrossIberia.stops.lisbon.summary",
    golfKey: "acrossIberia.stops.lisbon.golf",
    cultureKey: "acrossIberia.stops.lisbon.culture",
    stayKey: "acrossIberia.stops.lisbon.stay",
  },
  {
    id: "algarve",
    x: 132,
    y: 348,
    labelX: 132,
    labelY: 382,
    labelAnchor: "middle",
    progress: 23,
    numberKey: "acrossIberia.stops.algarve.number",
    regionKey: "acrossIberia.stops.algarve.region",
    titleKey: "acrossIberia.stops.algarve.title",
    summaryKey: "acrossIberia.stops.algarve.summary",
    golfKey: "acrossIberia.stops.algarve.golf",
    cultureKey: "acrossIberia.stops.algarve.culture",
    stayKey: "acrossIberia.stops.algarve.stay",
  },
  {
    id: "andalusia",
    x: 256,
    y: 380,
    labelX: 274,
    labelY: 418,
    labelAnchor: "middle",
    progress: 51,
    numberKey: "acrossIberia.stops.andalusia.number",
    regionKey: "acrossIberia.stops.andalusia.region",
    titleKey: "acrossIberia.stops.andalusia.title",
    summaryKey: "acrossIberia.stops.andalusia.summary",
    golfKey: "acrossIberia.stops.andalusia.golf",
    cultureKey: "acrossIberia.stops.andalusia.culture",
    stayKey: "acrossIberia.stops.andalusia.stay",
  },
  {
    id: "valencia",
    x: 446,
    y: 254,
    labelX: 428,
    labelY: 240,
    labelAnchor: "end",
    progress: 100,
    numberKey: "acrossIberia.stops.valencia.number",
    regionKey: "acrossIberia.stops.valencia.region",
    titleKey: "acrossIberia.stops.valencia.title",
    summaryKey: "acrossIberia.stops.valencia.summary",
    golfKey: "acrossIberia.stops.valencia.golf",
    cultureKey: "acrossIberia.stops.valencia.culture",
    stayKey: "acrossIberia.stops.valencia.stay",
  },
];

const IBERIA_LANDMASS_PATH =
  "M 102 74 C 110 62 124 56 142 58 L 220 60 C 266 60 318 62 362 74 C 414 88 468 104 518 122 C 514 142 504 162 492 178 C 476 198 460 218 450 242 C 444 256 446 268 456 286 C 464 300 454 316 436 332 C 414 352 388 368 354 376 C 322 384 292 388 260 394 C 242 396 226 394 214 384 C 198 370 184 362 162 364 C 140 366 122 364 106 356 C 102 342 108 326 112 310 C 116 292 104 274 96 256 C 92 246 96 234 100 220 C 106 196 108 168 108 140 C 108 118 98 92 102 74 Z";

const PORTUGAL_BORDER_PATH =
  "M 114 124 C 134 128 154 130 170 134 C 178 156 178 182 174 206 C 170 228 162 248 166 268 C 172 288 184 304 182 326 C 180 340 176 352 174 362";

const ROUTE_CURVE_PATH = "M 104 248 Q 98 304 132 348 Q 192 384 256 380 Q 378 364 446 254";

const AUTO_TOUR_INTERVAL_MS = 4200;

const ROUTE_STOPS_BY_ID: Record<StopId, RouteStop> = {
  lisbon: ROUTE_STOPS[0]!,
  algarve: ROUTE_STOPS[1]!,
  andalusia: ROUTE_STOPS[2]!,
  valencia: ROUTE_STOPS[3]!,
};

export function IberiaRouteMap() {
  const { t } = useI18n();
  const [activeId, setActiveId] = createSignal<StopId>("lisbon");
  const [isPlaying, setIsPlaying] = createSignal(false);
  const tabRefs: Array<HTMLButtonElement | undefined> = [];

  const activeStop = createMemo(() => ROUTE_STOPS_BY_ID[activeId()]);
  const activeIndex = createMemo(() => ROUTE_STOPS.findIndex((stop) => stop.id === activeId()));

  const selectStop = (id: StopId, focusTab = false) => {
    setIsPlaying(false);
    setActiveId(id);
    if (focusTab) {
      const idx = ROUTE_STOPS.findIndex((stop) => stop.id === id);
      tabRefs[idx]?.focus();
    }
  };

  const togglePlayback = () => {
    setIsPlaying((prev) => {
      const next = !prev;
      if (next) {
        const nextIdx = (activeIndex() + 1) % ROUTE_STOPS.length;
        const target = ROUTE_STOPS[nextIdx];
        if (target) {
          setActiveId(target.id);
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
        setActiveId((current) => {
          const currentIdx = ROUTE_STOPS.findIndex((stop) => stop.id === current);
          const nextIdx = (currentIdx + 1) % ROUTE_STOPS.length;
          return ROUTE_STOPS[nextIdx]?.id ?? "lisbon";
        });
      }, AUTO_TOUR_INTERVAL_MS);

      return () => {
        window.clearInterval(timer);
      };
    },
  );

  const handleTabKeyDown = (index: number, event: KeyboardEvent) => {
    let nextIndex: number | undefined;

    if (event.key === "ArrowRight") {
      nextIndex = (index + 1) % ROUTE_STOPS.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (index - 1 + ROUTE_STOPS.length) % ROUTE_STOPS.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = ROUTE_STOPS.length - 1;
    }

    if (nextIndex !== undefined) {
      event.preventDefault();
      const target = ROUTE_STOPS[nextIndex];
      if (target) {
        selectStop(target.id, true);
      }
    }
  };

  return (
    <div class="route-explorer">
      <div class="route-explorer__grid">
        <div class="route-explorer__map-card">
          <svg
            class="route-explorer__svg"
            viewBox="0 0 600 460"
            role="img"
            aria-label={t("a11y.routeMapLabel")}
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

            {/* Coordinate ticks & minimal compass accent */}
            <g
              aria-hidden="true"
              fill="currentColor"
              fill-opacity="0.45"
              font-family="var(--font-body)"
              font-size="9"
              letter-spacing="0.12em"
            >
              <text x="32" y="88">
                42°N
              </text>
              <text x="32" y="272">
                39°N
              </text>
              <text x="32" y="364">
                37°N
              </text>
              <text x="568" y="428" text-anchor="end">
                0°E
              </text>
            </g>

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

            {/* Iberian Peninsula stylized coastline */}
            <path
              aria-hidden="true"
              d={IBERIA_LANDMASS_PATH}
              fill="currentColor"
              fill-opacity="0.06"
              stroke="currentColor"
              stroke-opacity="0.34"
              stroke-width="1.5"
              stroke-linejoin="round"
            />

            {/* Balearic Islands silhouette */}
            <g
              aria-hidden="true"
              fill="currentColor"
              fill-opacity="0.06"
              stroke="currentColor"
              stroke-opacity="0.28"
              stroke-width="1.25"
            >
              <path d="M 520 238 C 530 232 542 236 544 246 C 542 254 530 256 520 250 Z" />
              <path d="M 494 270 C 500 266 508 270 506 278 C 502 282 494 278 494 270 Z" />
            </g>

            {/* Subtle Portugal–Spain frontier */}
            <path
              aria-hidden="true"
              d={PORTUGAL_BORDER_PATH}
              fill="none"
              stroke="currentColor"
              stroke-opacity="0.22"
              stroke-width="1"
              stroke-dasharray="3 4"
            />

            {/* Base curved dashed journey arc */}
            <path
              aria-hidden="true"
              d={ROUTE_CURVE_PATH}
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
              d={ROUTE_CURVE_PATH}
              pathLength={100}
              fill="none"
              stroke="var(--color-accent)"
              stroke-width="2.5"
              stroke-linecap="round"
              stroke-dasharray="100"
              stroke-dashoffset={100 - activeStop().progress}
            />

            {/* Interactive stop markers */}
            {ROUTE_STOPS.map((stop, index) => {
              const isActive = () => activeId() === stop.id;
              const isVisited = () => index <= activeIndex();
              return (
                <a
                  href={`#route-panel-${stop.id}`}
                  aria-current={isActive() ? "step" : undefined}
                  aria-label={`${t(stop.numberKey)} — ${t(stop.titleKey)}`}
                  onClick={(event) => {
                    event.preventDefault();
                    selectStop(stop.id);
                  }}
                >
                  {/* Enlarged invisible hit area for comfortable pointer interaction */}
                  <circle cx={stop.x} cy={stop.y} r="22" fill="transparent" />

                  {/* Gentle animated pulse ring on the active stop */}
                  <Show when={isActive()}>
                    <circle
                      class="route-explorer__pulse"
                      cx={stop.x}
                      cy={stop.y}
                      r="14"
                      fill="none"
                      stroke="var(--color-accent)"
                      stroke-width="1.5"
                    />
                  </Show>

                  {/* Halo ring */}
                  <circle
                    class="route-explorer__halo"
                    cx={stop.x}
                    cy={stop.y}
                    r={isActive() ? 16 : 11}
                    fill="none"
                    stroke={isActive() ? "var(--color-accent)" : "var(--color-gold)"}
                    stroke-opacity={isActive() ? 0.85 : isVisited() ? 0.45 : 0.25}
                    stroke-width={isActive() ? 1.5 : 1}
                  />

                  {/* Marker core */}
                  <circle
                    class="route-explorer__marker"
                    cx={stop.x}
                    cy={stop.y}
                    r={isActive() ? 9 : 6}
                    fill={
                      isActive()
                        ? "var(--color-accent)"
                        : isVisited()
                          ? "var(--color-gold)"
                          : "var(--color-surface)"
                    }
                    stroke={isActive() ? "var(--color-gold)" : "var(--color-gold)"}
                    stroke-width="2"
                  />

                  {/* Stop chapter label */}
                  <text
                    class="route-explorer__label"
                    x={stop.labelX}
                    y={stop.labelY}
                    text-anchor={stop.labelAnchor}
                    fill="currentColor"
                    fill-opacity={isActive() ? 1 : 0.72}
                    font-family="var(--font-body)"
                    font-size={isActive() ? "12" : "11"}
                    font-weight={isActive() ? "600" : "500"}
                    letter-spacing="0.04em"
                  >
                    {`${t(stop.numberKey)} · ${t(stop.titleKey)}`}
                  </text>
                </a>
              );
            })}
          </svg>

          <div class="route-explorer__map-footer">
            <span class="route-explorer__step-counter" aria-live="polite">
              {`${t(activeStop().numberKey)} / 0${ROUTE_STOPS.length}`}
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
          <div class="route-explorer__tab-list" role="tablist" aria-label={t("a11y.routeMapLabel")}>
            {ROUTE_STOPS.map((stop, index) => {
              const isActive = () => activeId() === stop.id;
              return (
                <button
                  ref={(el) => {
                    tabRefs[index] = el;
                  }}
                  id={`route-tab-${stop.id}`}
                  type="button"
                  role="tab"
                  class={
                    isActive()
                      ? "route-explorer__tab route-explorer__tab--active"
                      : "route-explorer__tab"
                  }
                  aria-selected={isActive() ? "true" : "false"}
                  aria-controls={`route-panel-${stop.id}`}
                  tabindex={isActive() ? 0 : -1}
                  onClick={() => selectStop(stop.id)}
                  onKeyDown={(event) => handleTabKeyDown(index, event)}
                >
                  <span>{t(stop.numberKey)}</span>
                  <span>{t(stop.titleKey)}</span>
                </button>
              );
            })}
          </div>

          <div
            id={`route-panel-${activeStop().id}`}
            class="route-explorer__panel"
            role="tabpanel"
            aria-labelledby={`route-tab-${activeStop().id}`}
          >
            <Show when={activeStop()} keyed>
              {(stop) => (
                <div class="route-explorer__panel-body">
                  <div class="route-explorer__chapter-num">{t(stop.numberKey)}</div>
                  <div class="route-explorer__chapter-region">{t(stop.regionKey)}</div>
                  <h3 class="route-explorer__chapter-title">{t(stop.titleKey)}</h3>
                  <p class="route-explorer__chapter-desc">{t(stop.summaryKey)}</p>

                  <dl class="route-explorer__highlights">
                    <div class="route-explorer__highlight">
                      <dt class="route-explorer__highlight-label">{t("acrossIberia.golfLabel")}</dt>
                      <dd class="route-explorer__highlight-value">{t(stop.golfKey)}</dd>
                    </div>
                    <div class="route-explorer__highlight">
                      <dt class="route-explorer__highlight-label">
                        {t("acrossIberia.cultureLabel")}
                      </dt>
                      <dd class="route-explorer__highlight-value">{t(stop.cultureKey)}</dd>
                    </div>
                    <div class="route-explorer__highlight">
                      <dt class="route-explorer__highlight-label">{t("acrossIberia.stayLabel")}</dt>
                      <dd class="route-explorer__highlight-value">{t(stop.stayKey)}</dd>
                    </div>
                  </dl>
                </div>
              )}
            </Show>
          </div>
        </div>
      </div>
    </div>
  );
}
