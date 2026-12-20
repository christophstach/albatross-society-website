import type {
  JourneyMapConfig,
  JourneyMapCoordinateLabel,
  LocalizedText,
} from "../../content/journeys/types";

export type MapPresetId = "iberia" | "scotland" | "japan" | "italy" | "minimal";

export interface MapPreset {
  readonly id: MapPresetId;
  readonly name: string;
  readonly regionHint: string;
  readonly viewBox: string;
  readonly landmassPath: string;
  readonly islandPaths?: readonly string[];
  readonly borderPaths: readonly string[];
  readonly coordinateLabels?: readonly JourneyMapCoordinateLabel[];
  readonly ariaLabel: LocalizedText;
  readonly defaultStopBounds: {
    readonly minX: number;
    readonly maxX: number;
    readonly minY: number;
    readonly maxY: number;
  };
}

const IBERIA_LANDMASS_PATH =
  "M 118 58 L 146 50 L 178 55 L 222 52 L 274 56 L 326 58 L 368 62 L 392 64 L 426 78 L 464 90 L 504 102 L 548 114 L 552 126 L 534 146 L 516 164 L 494 176 L 478 190 L 468 214 L 456 236 L 446 254 L 462 278 L 454 298 L 434 322 L 408 338 L 382 360 L 344 364 L 306 364 L 274 374 L 254 388 L 236 382 L 216 366 L 194 352 L 178 344 L 154 352 L 128 352 L 109 350 L 114 334 L 116 314 L 112 292 L 118 282 L 106 270 L 94 256 L 104 248 L 96 236 L 104 214 L 114 190 L 120 156 L 113 122 L 112 100 L 99 78 Z";

const PORTUGAL_BORDER_PATH =
  "M 113 122 L 144 122 L 164 120 L 202 118 L 200 144 L 184 184 L 176 224 L 180 260 L 170 294 L 178 344";

const SCOTLAND_LANDMASS_PATH =
  "M 232 66 C 254 58 286 56 312 64 C 324 68 326 84 316 98 C 304 114 308 126 326 132 C 350 138 378 142 396 154 C 402 168 394 190 382 212 C 370 232 368 248 374 264 C 364 274 348 278 340 288 C 354 296 376 304 392 322 C 400 338 398 362 388 386 C 378 402 356 410 326 412 C 296 414 268 410 246 400 C 232 392 224 374 226 354 C 228 336 220 320 208 306 C 198 294 200 276 210 260 C 218 244 214 228 202 214 C 192 200 194 182 206 168 C 216 156 212 138 204 122 C 198 106 206 86 220 74 Z";

const SCOTLAND_HIGHLAND_BORDER_PATH =
  "M 222 274 C 256 254 294 234 332 214 C 352 204 370 194 388 186";

const SCOTLAND_SOUTHERN_BORDER_PATH =
  "M 232 356 C 266 352 304 344 342 332 C 362 326 378 322 392 322";

const JAPAN_HONSHU_PATH =
  "M 404 118 C 418 112 432 120 436 136 C 440 162 436 192 426 222 C 418 246 414 272 400 292 C 386 310 364 316 340 318 C 314 320 290 324 266 332 C 242 340 218 346 196 342 C 186 338 184 326 194 316 C 212 302 238 294 264 286 C 290 278 318 270 340 254 C 362 238 376 214 384 186 C 390 164 392 138 404 118 Z";

const ITALY_LANDMASS_PATH =
  "M 176 92 C 204 72 246 66 286 72 C 316 78 340 94 348 114 C 334 126 314 134 302 146 C 314 166 334 190 356 214 C 378 238 402 260 428 282 C 444 296 456 308 450 320 C 442 328 424 326 408 314 C 394 304 386 308 386 322 C 386 342 378 364 364 378 C 354 386 342 384 338 372 C 336 354 344 334 338 314 C 328 288 304 266 280 242 C 258 220 238 198 224 174 C 212 154 192 146 172 146 C 160 132 162 108 176 92 Z";

const ITALY_ALPINE_BORDER_PATH = "M 176 92 C 204 78 242 74 282 80 C 310 86 332 98 344 114";

const MINIMAL_FRAME_PATH = "M 96 84 L 504 84 L 504 376 L 96 376 Z";

export const MAP_PRESETS: readonly MapPreset[] = [
  {
    id: "iberia",
    name: "Iberian Peninsula",
    regionHint: "Portugal & Spain",
    viewBox: "0 0 600 460",
    landmassPath: IBERIA_LANDMASS_PATH,
    islandPaths: [
      "M 516 238 L 534 226 L 548 232 L 542 250 L 522 254 Z",
      "M 556 220 L 568 218 L 570 227 L 558 228 Z",
      "M 488 266 L 500 262 L 502 271 L 490 274 Z",
    ],
    borderPaths: [PORTUGAL_BORDER_PATH],
    coordinateLabels: [
      { x: 32, y: 88, text: "42°N" },
      { x: 32, y: 272, text: "39°N" },
      { x: 32, y: 364, text: "37°N" },
      { x: 568, y: 428, text: "0°E", anchor: "end" },
    ],
    ariaLabel: {
      en: "Iberian Peninsula journey route map",
      "zh-Hans": "伊比利亚半岛旅程路线图",
      "zh-Hant": "伊比利半島旅程路線圖",
    },
    defaultStopBounds: {
      minX: 112,
      maxX: 448,
      minY: 108,
      maxY: 368,
    },
  },
  {
    id: "scotland",
    name: "Scotland & Northern Isles",
    regionHint: "Highlands, Fife & Ayrshire",
    viewBox: "0 0 600 460",
    landmassPath: SCOTLAND_LANDMASS_PATH,
    islandPaths: [
      "M 164 134 C 174 128 184 136 182 152 C 178 164 166 168 158 158 C 154 148 158 138 164 134 Z",
      "M 136 106 C 144 96 154 102 152 118 C 148 134 138 148 132 140 C 128 128 130 114 136 106 Z",
      "M 284 36 C 296 32 308 38 304 46 C 296 50 284 46 284 36 Z",
    ],
    borderPaths: [SCOTLAND_HIGHLAND_BORDER_PATH, SCOTLAND_SOUTHERN_BORDER_PATH],
    coordinateLabels: [
      { x: 32, y: 96, text: "58°N" },
      { x: 32, y: 288, text: "56°N" },
      { x: 568, y: 428, text: "4°W", anchor: "end" },
    ],
    ariaLabel: {
      en: "Scotland and northern British Isles journey route map",
      "zh-Hans": "苏格兰及不列颠北部旅程路线图",
      "zh-Hant": "蘇格蘭及不列顛北部旅程路線圖",
    },
    defaultStopBounds: {
      minX: 214,
      maxX: 382,
      minY: 96,
      maxY: 374,
    },
  },
  {
    id: "japan",
    name: "Japanese Archipelago",
    regionHint: "Hokkaido, Honshu, Shikoku & Kyushu",
    viewBox: "0 0 600 460",
    landmassPath: JAPAN_HONSHU_PATH,
    islandPaths: [
      "M 412 52 C 436 44 466 48 486 64 C 492 78 480 96 460 104 C 438 110 416 104 406 90 C 400 76 402 60 412 52 Z",
      "M 246 346 C 266 338 290 342 302 354 C 296 368 274 374 252 368 C 242 364 240 352 246 346 Z",
      "M 152 346 C 170 340 186 350 188 370 C 188 390 176 410 160 412 C 146 410 138 392 140 374 C 142 360 144 350 152 346 Z",
    ],
    borderPaths: [],
    coordinateLabels: [
      { x: 32, y: 124, text: "40°N" },
      { x: 32, y: 296, text: "35°N" },
      { x: 568, y: 428, text: "138°E", anchor: "end" },
    ],
    ariaLabel: {
      en: "Japanese archipelago journey route map",
      "zh-Hans": "日本列岛旅程路线图",
      "zh-Hant": "日本列島旅程路線圖",
    },
    defaultStopBounds: {
      minX: 162,
      maxX: 446,
      minY: 90,
      maxY: 376,
    },
  },
  {
    id: "italy",
    name: "Italian Peninsula",
    regionHint: "Northern Lakes, Tuscany, Rome & Islands",
    viewBox: "0 0 600 460",
    landmassPath: ITALY_LANDMASS_PATH,
    islandPaths: [
      "M 284 378 C 308 372 332 376 344 388 C 336 404 314 414 292 406 C 280 400 276 386 284 378 Z",
      "M 164 258 C 178 250 194 258 196 280 C 198 304 188 326 172 328 C 158 326 152 304 154 282 C 156 270 158 262 164 258 Z",
    ],
    borderPaths: [ITALY_ALPINE_BORDER_PATH],
    coordinateLabels: [
      { x: 32, y: 112, text: "45°N" },
      { x: 32, y: 278, text: "41°N" },
      { x: 568, y: 428, text: "12°E", anchor: "end" },
    ],
    ariaLabel: {
      en: "Italian Peninsula journey route map",
      "zh-Hans": "意大利半岛旅程路线图",
      "zh-Hant": "義大利半島旅程路線圖",
    },
    defaultStopBounds: {
      minX: 184,
      maxX: 416,
      minY: 96,
      maxY: 364,
    },
  },
  {
    id: "minimal",
    name: "Minimal Cartographic Frame",
    regionHint: "Custom or Multi-Region Route",
    viewBox: "0 0 600 460",
    landmassPath: MINIMAL_FRAME_PATH,
    islandPaths: [],
    borderPaths: [],
    coordinateLabels: [],
    ariaLabel: {
      en: "Curated journey route map",
      "zh-Hans": "精选旅程路线图",
      "zh-Hant": "精選旅程路線圖",
    },
    defaultStopBounds: {
      minX: 132,
      maxX: 468,
      minY: 120,
      maxY: 340,
    },
  },
] as const;

const PRESET_BY_ID: Readonly<Record<MapPresetId, MapPreset>> = {
  iberia: MAP_PRESETS[0]!,
  scotland: MAP_PRESETS[1]!,
  japan: MAP_PRESETS[2]!,
  italy: MAP_PRESETS[3]!,
  minimal: MAP_PRESETS[4]!,
};

export function getMapPresetById(id: MapPresetId): MapPreset {
  return PRESET_BY_ID[id];
}

export function detectMapPresetId(config: JourneyMapConfig): MapPresetId | "custom" {
  const normalizedPath = config.landmassPath.trim();
  for (const preset of MAP_PRESETS) {
    if (preset.landmassPath.trim() === normalizedPath) {
      return preset.id;
    }
  }
  return "custom";
}

export function applyMapPresetToConfig(
  current: JourneyMapConfig,
  preset: MapPreset,
): JourneyMapConfig {
  return {
    viewBox: preset.viewBox,
    landmassPath: preset.landmassPath,
    ...(preset.islandPaths ? { islandPaths: [...preset.islandPaths] } : {}),
    borderPaths: [...preset.borderPaths],
    ...(preset.coordinateLabels
      ? { coordinateLabels: preset.coordinateLabels.map((label) => ({ ...label })) }
      : {}),
    routeCurvePath: current.routeCurvePath,
    routeLength: current.routeLength,
    stops: current.stops.map((stop) => ({ ...stop })),
    ariaLabel: { ...preset.ariaLabel },
  };
}
