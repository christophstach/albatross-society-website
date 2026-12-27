import type { RuntimeEnvInput } from "../env.ts";

export type WaitUntil = (task: Promise<unknown>) => void;

export interface APIEvent {
  readonly request: Request;
  readonly params: Readonly<Record<string, string>>;
  readonly env: RuntimeEnvInput;
  /** Keeps background work alive after the response. Without it, the work is awaited. */
  readonly waitUntil: WaitUntil | undefined;
}

export type APIHandler = (event: APIEvent) => Response | Promise<Response>;
