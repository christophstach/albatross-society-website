import type { EmailMessageBuilder } from "@cloudflare/workers-types";
import { Effect, Option } from "effect";
import { en } from "@albatross/web/i18n/dictionaries/en";
import { inquiryRecipient } from "./approved-admins.ts";
import { extractEmailBinding, getSiteUrl, type RuntimeEnvInput } from "./env.ts";
import type { InquiryRecord } from "./inquiries.ts";
import { classifySendError, SEND_TIMEOUT_MS, type SendResult } from "./notification-policy.ts";

const groups = new Map([
  ["couple", en.inquiry.partyCouple],
  ["small-group", en.inquiry.partySmallGroup],
  ["private-club", en.inquiry.partyPrivateClub],
]);
const seasons = new Map([
  ["spring", en.inquiry.seasonSpring],
  ["autumn", en.inquiry.seasonAutumn],
  ["custom", en.inquiry.seasonCustom],
]);

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function buildMessage(env: RuntimeEnvInput, record: InquiryRecord): EmailMessageBuilder {
  const link = new URL("/admin/inquiries", getSiteUrl(env));
  link.searchParams.set("inquiry", record.id);
  const details = [
    "Name: " + record.name,
    "Email: " + record.email,
    "Journey: " + (record.journeySlug || en.inquiry.journeyBespokeOption),
    "Group size: " + (groups.get(record.groupSize) || record.groupSize || "Unspecified"),
    "Preferred season: " +
      (seasons.get(record.preferredSeason) || record.preferredSeason || "Unspecified"),
    "Submitted: " + record.createdAt,
    "",
    "Message:",
    record.message,
  ].join("\n");
  return {
    from: { name: "Albatross Society", email: "concierge@albatross-society.com" },
    to: inquiryRecipient,
    replyTo: record.email,
    subject: "New inquiry — " + record.name.replaceAll(/\s+/gu, " "),
    text: details + "\n\nView Inquiry: " + link.href,
    html:
      "<p>" +
      escapeHtml(details).replaceAll("\n", "<br>") +
      '</p><p><a href="' +
      escapeHtml(link.href) +
      '">View Inquiry</a></p>',
  };
}

function readSendResponse(response: unknown): SendResult {
  return typeof response === "object" &&
    response !== null &&
    "messageId" in response &&
    typeof response.messageId === "string" &&
    response.messageId !== ""
    ? { type: "sent", messageId: response.messageId }
    : { type: "unknown", code: "MESSAGE_ID_MISSING" };
}

/** Tries once and never fails: the result says what is known about the delivery. */
export function sendInquiryEmail(
  env: RuntimeEnvInput,
  record: InquiryRecord,
): Effect.Effect<SendResult> {
  const mail = extractEmailBinding(env);
  // Nothing was sent, and a corrected deployment can still deliver the message.
  if (!mail) return Effect.succeed({ type: "retryable", code: "MAIL_BINDING_MISSING" });
  return Effect.tryPromise({
    try: async () => mail.send(buildMessage(env, record)),
    catch: classifySendError,
  }).pipe(
    Effect.map(readSendResponse),
    Effect.catch((result) => Effect.succeed(result)),
    Effect.timeoutOption(SEND_TIMEOUT_MS),
    Effect.map(Option.getOrElse((): SendResult => ({ type: "unknown", code: "TIMEOUT" }))),
  );
}
