import { For, Show, createEffect, createMemo, createSignal } from "solid-js";
import type { JourneyMapConfig, JourneyMapStop, JourneyStop } from "../../content/journeys/types";
import type { Locale } from "../../i18n";
import {
  MAP_PRESETS,
  applyMapPresetToConfig,
  detectMapPresetId,
  type MapPreset,
} from "./mapPresets";
import {
  MAP_PADDING,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  clampMapPoint,
  computeLabelPlacement,
  computeRouteCurvePath,
  computeStopProgresses,
  detectLabelPlacement,
  type LabelPlacement,
} from "./routeGeometry";

export interface RouteMapBuilderProps {
  readonly mapConfig: JourneyMapConfig;
  readonly stops: readonly JourneyStop[];
  readonly activeLocale: Locale;
  readonly selectedStopId: string | null;
  readonly onSelectStop: (stopId: string) => void;
  readonly onChangeMapConfig: (next: JourneyMapConfig) => void;
  readonly onAddStopAt?: (x: number, y: number) => void;
  readonly onJsonValidationChange?: (error: string | null) => void;
}

const LABEL_PLACEMENT_OPTIONS: readonly {
  readonly value: LabelPlacement;
  readonly label: string;
}[] = [
  { value: "top", label: "Top" },
  { value: "bottom", label: "Bottom" },
  { value: "left", label: "Left" },
  { value: "right", label: "Right" },
];

type PinPointerEvent = PointerEvent & { readonly currentTarget: Element };

export function parseMapConfigJson(raw: string): {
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

  const record: Readonly<Record<string, unknown>> = { ...parsed };
  if (typeof record.viewBox !== "string" || typeof record.landmassPath !== "string") {
    return {
      config: null,
      error: "Map configuration must include string fields “viewBox” and “landmassPath”.",
    };
  }
  if (typeof record.routeCurvePath !== "string" || typeof record.routeLength !== "number") {
    return {
      config: null,
      error: "Map configuration must include “routeCurvePath” (string) and “routeLength” (number).",
    };
  }
  if (!Array.isArray(record.borderPaths) || !Array.isArray(record.stops)) {
    return {
      config: null,
      error: "Map configuration must include array fields “borderPaths” and “stops”.",
    };
  }
  if (
    typeof record.ariaLabel !== "object" ||
    record.ariaLabel === null ||
    Array.isArray(record.ariaLabel)
  ) {
    return {
      config: null,
      error: "Map configuration must include localized object “ariaLabel”.",
    };
  }

  // @ts-expect-error -- Only the outline is checked, so that the editor keeps accepting unfinished maps. The server checks every field on save.
  return { config: parsed, error: null };
}

function getStopDisplayText(
  stop: JourneyStop | undefined,
  stopId: string,
  locale: Locale,
  index: number,
): { readonly number: string; readonly title: string } {
  const fallbackNum = String(index + 1).padStart(2, "0");
  if (!stop) {
    return { number: fallbackNum, title: stopId };
  }

  const num = stop.number[locale].trim() || stop.number.en.trim() || fallbackNum;
  const title =
    stop.title[locale].trim() ||
    stop.title.en.trim() ||
    stop.title["zh-Hans"].trim() ||
    stop.title["zh-Hant"].trim() ||
    stop.id;

  return { number: num, title };
}

export function RouteMapBuilder(props: RouteMapBuilderProps) {
  let svgRef: SVGSVGElement | undefined;
  let internalJsonUpdate = false;

  const [draggingStopId, setDraggingStopId] = createSignal<string | null>(null);
  const [placeMode, setPlaceMode] = createSignal(false);
  const [rawJson, setRawJson] = createSignal("");
  const [jsonError, setJsonError] = createSignal<string | null>(null);

  createEffect(
    () => props.mapConfig,
    (config) => {
      if (internalJsonUpdate) {
        internalJsonUpdate = false;
        return;
      }
      setRawJson(JSON.stringify(config, null, 2));
      setJsonError(null);
      props.onJsonValidationChange?.(null);
    },
  );

  const detectedPresetId = createMemo(() => detectMapPresetId(props.mapConfig));

  const stopsById = createMemo(() => {
    const map = new Map<string, JourneyStop>();
    for (const stop of props.stops) {
      map.set(stop.id, stop);
    }
    return map;
  });

  const mapStopsById = createMemo(() => {
    const map = new Map<string, JourneyMapStop>();
    for (const stop of props.mapConfig.stops) {
      map.set(stop.stopId, stop);
    }
    return map;
  });

  const stopIds = createMemo(() => props.mapConfig.stops.map((stop) => stop.stopId));

  const selectedMapStop = createMemo<JourneyMapStop | undefined>(() => {
    const id = props.selectedStopId;
    if (!id) {
      return undefined;
    }
    return mapStopsById().get(id);
  });

  const selectedStopDisplay = createMemo(() => {
    const mapStop = selectedMapStop();
    if (!mapStop) {
      return null;
    }
    const index = props.mapConfig.stops.findIndex((s) => s.stopId === mapStop.stopId);
    return getStopDisplayText(
      stopsById().get(mapStop.stopId),
      mapStop.stopId,
      props.activeLocale,
      Math.max(index, 0),
    );
  });

  const selectedLabelPlacement = createMemo<LabelPlacement | null>(() => {
    const mapStop = selectedMapStop();
    return mapStop ? detectLabelPlacement(mapStop) : null;
  });

  const commitStopsUpdate = (nextStops: readonly JourneyMapStop[]): void => {
    const progresses = computeStopProgresses(nextStops);
    const updatedStops: JourneyMapStop[] = nextStops.map((stop, index) => ({
      ...stop,
      progress: progresses[index] ?? 0,
    }));

    props.onChangeMapConfig({
      ...props.mapConfig,
      stops: updatedStops,
      routeCurvePath: computeRouteCurvePath(updatedStops),
      routeLength: 100,
    });
  };

  const moveStopTo = (stopId: string, targetX: number, targetY: number): void => {
    const clamped = clampMapPoint(targetX, targetY);
    const nextStops = props.mapConfig.stops.map((stop) => {
      if (stop.stopId !== stopId) {
        return stop;
      }
      const dx = stop.labelX - stop.x;
      const dy = stop.labelY - stop.y;
      return {
        ...stop,
        x: clamped.x,
        y: clamped.y,
        labelX: clamped.x + dx,
        labelY: clamped.y + dy,
      };
    });
    commitStopsUpdate(nextStops);
  };

  const updateSelectedLabelPlacement = (placement: LabelPlacement): void => {
    const current = selectedMapStop();
    if (!current) {
      return;
    }
    const nextLabel = computeLabelPlacement(current.x, current.y, placement);
    const nextStops = props.mapConfig.stops.map((stop) =>
      stop.stopId === current.stopId
        ? {
            ...stop,
            labelX: nextLabel.labelX,
            labelY: nextLabel.labelY,
            labelAnchor: nextLabel.labelAnchor,
          }
        : stop,
    );
    commitStopsUpdate(nextStops);
  };

  const clientPointToSvgCoords = (
    clientX: number,
    clientY: number,
  ): { x: number; y: number } | null => {
    if (!svgRef) {
      return null;
    }
    const rect = svgRef.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return null;
    }
    const rawX = ((clientX - rect.left) / rect.width) * MAP_VIEWBOX_WIDTH;
    const rawY = ((clientY - rect.top) / rect.height) * MAP_VIEWBOX_HEIGHT;
    return clampMapPoint(rawX, rawY);
  };

  const handleSelectPreset = (preset: MapPreset): void => {
    props.onChangeMapConfig(applyMapPresetToConfig(props.mapConfig, preset));
  };

  const handlePinPointerDown = (stopId: string, event: PinPointerEvent): void => {
    if (placeMode()) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    props.onSelectStop(stopId);
    setDraggingStopId(stopId);

    const target = event.currentTarget;
    if (typeof target.setPointerCapture === "function") {
      try {
        target.setPointerCapture(event.pointerId);
      } catch {
        // Ignore synthetic test events without an active pointer ID.
      }
    }
  };

  const handlePinPointerMove = (stopId: string, event: PointerEvent): void => {
    if (draggingStopId() !== stopId) {
      return;
    }
    const coords = clientPointToSvgCoords(event.clientX, event.clientY);
    if (!coords) {
      return;
    }
    moveStopTo(stopId, coords.x, coords.y);
  };

  const handlePinPointerEnd = (stopId: string, event: PinPointerEvent): void => {
    if (draggingStopId() !== stopId) {
      return;
    }
    setDraggingStopId(null);
    const target = event.currentTarget;
    if (typeof target.releasePointerCapture === "function") {
      try {
        target.releasePointerCapture(event.pointerId);
      } catch {
        // Ignore if pointer capture was not active.
      }
    }
  };

  const handlePinKeyDown = (mapStop: JourneyMapStop, event: KeyboardEvent): void => {
    const step = event.shiftKey ? 2 : 10;
    if (event.key === "ArrowUp") {
      event.preventDefault();
      props.onSelectStop(mapStop.stopId);
      moveStopTo(mapStop.stopId, mapStop.x, mapStop.y - step);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      props.onSelectStop(mapStop.stopId);
      moveStopTo(mapStop.stopId, mapStop.x, mapStop.y + step);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      props.onSelectStop(mapStop.stopId);
      moveStopTo(mapStop.stopId, mapStop.x - step, mapStop.y);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      props.onSelectStop(mapStop.stopId);
      moveStopTo(mapStop.stopId, mapStop.x + step, mapStop.y);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      props.onSelectStop(mapStop.stopId);
    }
  };

  const handlePlaceOverlayClick = (event: MouseEvent): void => {
    event.preventDefault();
    if (!placeMode() || !props.onAddStopAt) {
      return;
    }
    const coords = clientPointToSvgCoords(event.clientX, event.clientY) ?? {
      x: MAP_VIEWBOX_WIDTH / 2,
      y: MAP_VIEWBOX_HEIGHT / 2,
    };
    props.onAddStopAt(coords.x, coords.y);
    setPlaceMode(false);
  };

  const handleRawJsonInput = (value: string): void => {
    setRawJson(value);
    const parsed = parseMapConfigJson(value);
    setJsonError(parsed.error);
    props.onJsonValidationChange?.(parsed.error);
    if (parsed.config) {
      internalJsonUpdate = true;
      props.onChangeMapConfig(parsed.config);
    }
  };

  return (
    <div class="admin-map-builder">
      {/* Regional Map Presets */}
      <div class="admin-map-builder__header">
        <div class="admin-map-builder__preset-meta">
          <span class="admin-label">Regional Map Silhouette</span>
          <Show when={detectedPresetId() === "custom"}>
            <span class="admin-badge admin-badge--draft">Custom SVG</span>
          </Show>
        </div>

        <fieldset class="admin-map-presets" aria-label="Regional map presets">
          <For each={MAP_PRESETS}>
            {(preset) => {
              const isSelected = () => detectedPresetId() === preset.id;
              return (
                <button
                  type="button"
                  class={
                    isSelected()
                      ? "admin-btn admin-btn--sm admin-map-preset-btn admin-map-preset-btn--active"
                      : "admin-btn admin-btn--secondary admin-btn--sm admin-map-preset-btn"
                  }
                  aria-pressed={isSelected() ? "true" : "false"}
                  onClick={() => handleSelectPreset(preset)}
                  title={preset.regionHint}
                >
                  {preset.name}
                </button>
              );
            }}
          </For>
        </fieldset>
      </div>

      {/* Canvas Toolbar */}
      <div class="admin-map-builder__tools">
        <Show when={props.onAddStopAt}>
          <button
            type="button"
            class={
              placeMode()
                ? "admin-btn admin-btn--primary admin-btn--sm"
                : "admin-btn admin-btn--secondary admin-btn--sm"
            }
            aria-pressed={placeMode() ? "true" : "false"}
            onClick={() => setPlaceMode((prev) => !prev)}
          >
            {placeMode() ? "Cancel Map Placement" : "Click map to add stop"}
          </button>
        </Show>

        <span class="admin-hint">
          {placeMode()
            ? "Click anywhere on the map canvas to drop a new stop pin."
            : "Drag pins directly on the map or focus a pin and use Arrow keys (Shift for fine nudge)."}
        </span>
      </div>

      {/* Interactive SVG Canvas */}
      <div
        class={
          placeMode()
            ? "admin-map-canvas admin-map-canvas--placing"
            : draggingStopId()
              ? "admin-map-canvas admin-map-canvas--dragging"
              : "admin-map-canvas"
        }
      >
        <svg
          ref={(el) => {
            svgRef = el;
          }}
          class="admin-map-canvas__svg"
          viewBox={props.mapConfig.viewBox}
          // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- Interactive SVG canvas cannot be replaced with an HTML grouping element
          role="group"
          aria-label="Interactive route map builder canvas"
        >
          {/* Cartographic graticule */}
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

          {/* Coordinate labels */}
          <Show when={(props.mapConfig.coordinateLabels?.length ?? 0) > 0}>
            <g
              aria-hidden="true"
              fill="currentColor"
              fill-opacity="0.35"
              font-family="var(--font-body)"
              font-size="9"
              letter-spacing="0.08em"
            >
              <For each={props.mapConfig.coordinateLabels ?? []}>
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
            d={props.mapConfig.landmassPath}
            fill="currentColor"
            fill-opacity="0.07"
            stroke="currentColor"
            stroke-opacity="0.36"
            stroke-width="1.5"
            stroke-linejoin="round"
          />

          {/* Optional islands */}
          <Show when={(props.mapConfig.islandPaths?.length ?? 0) > 0}>
            <g
              aria-hidden="true"
              fill="currentColor"
              fill-opacity="0.07"
              stroke="currentColor"
              stroke-opacity="0.28"
              stroke-width="1.25"
            >
              <For each={props.mapConfig.islandPaths ?? []}>
                {(islandPath) => <path d={islandPath} />}
              </For>
            </g>
          </Show>

          {/* Subtle internal borders */}
          <For each={props.mapConfig.borderPaths}>
            {(borderPath) => (
              <path
                aria-hidden="true"
                d={borderPath}
                fill="none"
                stroke="currentColor"
                stroke-opacity="0.24"
                stroke-width="1"
                stroke-dasharray="3 4"
              />
            )}
          </For>

          {/* Dashed base route curve */}
          <Show when={props.mapConfig.routeCurvePath.trim().length > 0}>
            <path
              aria-hidden="true"
              d={props.mapConfig.routeCurvePath}
              fill="none"
              stroke="var(--color-gold)"
              stroke-opacity="0.7"
              stroke-width="2"
              stroke-dasharray="5 5"
              stroke-linecap="round"
            />
          </Show>

          {/* Interactive stop pins */}
          <For each={stopIds()}>
            {(stopId, index) => {
              const mapStop = () => mapStopsById().get(stopId);
              const isSelected = () => props.selectedStopId === stopId;
              const isDragging = () => draggingStopId() === stopId;
              const display = () =>
                getStopDisplayText(stopsById().get(stopId), stopId, props.activeLocale, index());

              return (
                <g>
                  <a
                    href={`#stop-card-${stopId}`}
                    class={
                      isSelected()
                        ? "admin-map-pin admin-map-pin--selected"
                        : isDragging()
                          ? "admin-map-pin admin-map-pin--dragging"
                          : "admin-map-pin"
                    }
                    aria-current={isSelected() ? "step" : undefined}
                    aria-label={`Stop ${display().number}: ${display().title} (${mapStop()?.x ?? 0}, ${mapStop()?.y ?? 0}). Use arrow keys to move.`}
                    onClick={(event) => {
                      event.preventDefault();
                      props.onSelectStop(stopId);
                    }}
                    onPointerDown={(event) => handlePinPointerDown(stopId, event)}
                    onPointerMove={(event) => handlePinPointerMove(stopId, event)}
                    onPointerUp={(event) => handlePinPointerEnd(stopId, event)}
                    onPointerCancel={(event) => handlePinPointerEnd(stopId, event)}
                    onKeyDown={(event) => {
                      const current = mapStop();
                      if (current) {
                        handlePinKeyDown(current, event);
                      }
                    }}
                  >
                    {/* Enlarged invisible hit target */}
                    <circle
                      cx={mapStop()?.x ?? 0}
                      cy={mapStop()?.y ?? 0}
                      r="34"
                      fill="transparent"
                    />

                    <g class="admin-map-pin__group">
                      {/* Outer halo */}
                      <circle
                        class="admin-map-pin__halo"
                        cx={mapStop()?.x ?? 0}
                        cy={mapStop()?.y ?? 0}
                        r={12}
                        fill="none"
                        stroke={isSelected() ? "var(--color-accent)" : "var(--color-gold)"}
                        stroke-opacity={isSelected() ? 0.9 : 0.45}
                        stroke-width={isSelected() ? 1.75 : 1}
                      />

                      {/* Pin core */}
                      <circle
                        class="admin-map-pin__core"
                        cx={mapStop()?.x ?? 0}
                        cy={mapStop()?.y ?? 0}
                        r={7.5}
                        fill={isSelected() ? "var(--color-accent)" : "var(--color-surface)"}
                        stroke="var(--color-gold)"
                        stroke-width="2"
                      />
                    </g>

                    {/* Stop label */}
                    <text
                      class="admin-map-pin__label"
                      x={mapStop()?.labelX ?? 0}
                      y={mapStop()?.labelY ?? 0}
                      text-anchor={mapStop()?.labelAnchor ?? "start"}
                      fill="currentColor"
                      fill-opacity={isSelected() ? 1 : 0.78}
                      font-family="var(--font-body)"
                      font-size={isSelected() ? "12" : "11"}
                      font-weight={isSelected() ? "600" : "500"}
                      letter-spacing="0.04em"
                    >
                      {`${display().number} · ${display().title}`}
                    </text>
                  </a>
                </g>
              );
            }}
          </For>

          {/* Click-to-place overlay when active */}
          <Show when={placeMode() && props.onAddStopAt}>
            <g
              // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- SVG canvas overlay cannot use an HTML button element
              role="button"
              tabindex={0}
              aria-label="Click anywhere on map canvas to place new stop"
              onClick={handlePlaceOverlayClick}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  props.onAddStopAt?.(MAP_VIEWBOX_WIDTH / 2, MAP_VIEWBOX_HEIGHT / 2);
                  setPlaceMode(false);
                }
              }}
            >
              <rect
                x="0"
                y="0"
                width={MAP_VIEWBOX_WIDTH}
                height={MAP_VIEWBOX_HEIGHT}
                fill="transparent"
              />
            </g>
          </Show>
        </svg>
      </div>

      {/* Selected Stop Inspector Strip */}
      <div class="admin-map-inspector">
        <Show
          when={selectedMapStop()}
          fallback={
            <p class="admin-hint">
              Select a stop pin on the map or a stop card on the right to adjust coordinates and
              label placement.
            </p>
          }
        >
          {(stop) => (
            <div class="admin-map-inspector__content">
              <div class="admin-map-inspector__title">
                <span class="admin-label">Selected Pin</span>
                <strong>
                  {selectedStopDisplay()?.number} · {selectedStopDisplay()?.title}
                </strong>
              </div>

              <div class="admin-map-inspector__coords">
                <label class="admin-map-inspector__coord-field" for="selected-pin-x">
                  <span class="admin-label">X</span>
                  <input
                    id="selected-pin-x"
                    name="pinX"
                    type="number"
                    inputmode="numeric"
                    autocomplete="off"
                    class="admin-input admin-input--compact"
                    min={MAP_PADDING}
                    max={MAP_VIEWBOX_WIDTH - MAP_PADDING}
                    value={stop().x}
                    onInput={(event) => {
                      const nextX = Number(event.currentTarget.value);
                      if (Number.isFinite(nextX)) {
                        moveStopTo(stop().stopId, nextX, stop().y);
                      }
                    }}
                  />
                </label>

                <label class="admin-map-inspector__coord-field" for="selected-pin-y">
                  <span class="admin-label">Y</span>
                  <input
                    id="selected-pin-y"
                    name="pinY"
                    type="number"
                    inputmode="numeric"
                    autocomplete="off"
                    class="admin-input admin-input--compact"
                    min={MAP_PADDING}
                    max={MAP_VIEWBOX_HEIGHT - MAP_PADDING}
                    value={stop().y}
                    onInput={(event) => {
                      const nextY = Number(event.currentTarget.value);
                      if (Number.isFinite(nextY)) {
                        moveStopTo(stop().stopId, stop().x, nextY);
                      }
                    }}
                  />
                </label>
              </div>

              <div class="admin-map-inspector__nudge">
                <span class="admin-label">Nudge Pin</span>
                <fieldset class="admin-map-nudge-pad" aria-label="Nudge selected stop pin">
                  <button
                    type="button"
                    class="admin-btn admin-btn--secondary admin-btn--sm admin-map-nudge-btn"
                    aria-label="Move stop left"
                    onClick={() => moveStopTo(stop().stopId, stop().x - 10, stop().y)}
                  >
                    <span aria-hidden="true">←</span>
                  </button>
                  <button
                    type="button"
                    class="admin-btn admin-btn--secondary admin-btn--sm admin-map-nudge-btn"
                    aria-label="Move stop up"
                    onClick={() => moveStopTo(stop().stopId, stop().x, stop().y - 10)}
                  >
                    <span aria-hidden="true">↑</span>
                  </button>
                  <button
                    type="button"
                    class="admin-btn admin-btn--secondary admin-btn--sm admin-map-nudge-btn"
                    aria-label="Move stop down"
                    onClick={() => moveStopTo(stop().stopId, stop().x, stop().y + 10)}
                  >
                    <span aria-hidden="true">↓</span>
                  </button>
                  <button
                    type="button"
                    class="admin-btn admin-btn--secondary admin-btn--sm admin-map-nudge-btn"
                    aria-label="Move stop right"
                    onClick={() => moveStopTo(stop().stopId, stop().x + 10, stop().y)}
                  >
                    <span aria-hidden="true">→</span>
                  </button>
                </fieldset>
              </div>

              <div class="admin-map-inspector__placement">
                <span class="admin-label">Label Placement</span>
                <fieldset class="admin-map-presets" aria-label="Stop label placement">
                  <For each={LABEL_PLACEMENT_OPTIONS}>
                    {(option) => {
                      const active = () => selectedLabelPlacement() === option.value;
                      return (
                        <button
                          type="button"
                          class={
                            active()
                              ? "admin-btn admin-btn--sm admin-map-preset-btn admin-map-preset-btn--active"
                              : "admin-btn admin-btn--secondary admin-btn--sm admin-map-preset-btn"
                          }
                          aria-pressed={active() ? "true" : "false"}
                          onClick={() => updateSelectedLabelPlacement(option.value)}
                        >
                          {option.label}
                        </button>
                      );
                    }}
                  </For>
                </fieldset>
              </div>
            </div>
          )}
        </Show>
      </div>

      {/* Advanced: Custom SVG & Raw JSON */}
      <details class="admin-advanced-panel">
        <summary class="admin-advanced-panel__summary">Advanced: Custom SVG &amp; Raw JSON</summary>
        <div class="admin-advanced-panel__body">
          <div class="admin-field">
            <label class="admin-field" for="journey-map-json">
              <span class="admin-label">JourneyMapConfig JSON</span>
              <textarea
                id="journey-map-json"
                name="map"
                spellcheck={false}
                autocomplete="off"
                class="admin-textarea admin-textarea--code"
                rows={10}
                value={rawJson()}
                onInput={(event) => handleRawJsonInput(event.currentTarget.value)}
                aria-invalid={jsonError() ? "true" : undefined}
                aria-describedby={jsonError() ? "journey-map-json-error" : undefined}
              />
            </label>
            <Show when={jsonError()}>
              {(error) => (
                <p id="journey-map-json-error" class="admin-field-error" role="alert">
                  {error()}
                </p>
              )}
            </Show>
          </div>
        </div>
      </details>
    </div>
  );
}
