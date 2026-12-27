/** Reads the records from the calls of a console spy. Everything written must be JSON. */
export function readRecords(calls: readonly (readonly unknown[])[]): unknown[] {
  return calls.map(([line]): unknown => JSON.parse(String(line)));
}

/** The record about a stored row that does not match its schema. */
export const unreadableRow = (table: string, recordId: unknown) => ({
  level: "error",
  message: "Stored row could not be read.",
  table,
  recordId,
});
