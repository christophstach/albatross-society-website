export { describeError, isError, type RecordFields } from "./fields.ts";
export { describeApiRequest, knownMethod, routePattern } from "./requests.ts";
export {
  inSpan,
  noteFailure,
  observe,
  scopeContext,
  setTraceHeaders,
  withholdLibraryOutput,
  writeRecord,
  type SpanName,
  type Work,
} from "./scope.ts";
