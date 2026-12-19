export interface APIEvent {
  readonly request: Request;
  readonly params?: Record<string, string>;
  readonly env?: unknown;
  readonly context?: unknown;
  readonly locals?: Record<string, unknown>;
}

export type APIHandler = (event: APIEvent) => Response | Promise<Response>;
