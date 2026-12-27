import * as Console from "effect/Console";
import * as Effect from "effect/Effect";
import * as Logger from "effect/Logger";
import { LogRecord } from "./fields.ts";

/**
 * Writes one line of JSON for each `LogRecord`. Other messages come from libraries and can contain
 * anything, so only the fact that there was one is written.
 */
const recordLogger = Logger.withLeveledConsole(
  Logger.make(({ message }) => {
    const entries: readonly unknown[] = Array.isArray(message) ? message : [message];
    const [record] = entries;
    return JSON.stringify(
      record instanceof LogRecord ? record : new LogRecord("Warn", "libraryOutput", {}),
    );
  }),
);

/** The loggers for every effect. They replace Effect's own, which prints whole causes. */
export const RECORD_LOGGERS = new Set([recordLogger]);

const RecordLogging = Logger.layer([recordLogger]);

/** Set once `withholdLibraryOutput` has replaced the global console. */
let output: Console.Console | undefined;

export function useOutput(console: Console.Console): void {
  output = console;
}

const LOG = { info: Effect.logInfo, warn: Effect.logWarning, error: Effect.logError };

/** Never throws, so a broken log cannot change an answer. */
export function write(create: () => LogRecord): void {
  try {
    const record = create();
    const { level } = record.toJSON();
    const log = level === "error" || level === "warn" ? LOG[level] : LOG.info;
    const logged = log(record).pipe(Effect.provide(RecordLogging));
    Effect.runSync(output ? Effect.provideService(logged, Console.Console, output) : logged);
  } catch {
    // There is nowhere left to report this.
  }
}
