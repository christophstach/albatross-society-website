import { Effect } from "effect";
import { en } from "../i18n/dictionaries/en.ts";
import { inquiryRecipient } from "./approved-admins.ts";
import { extractEmailBinding, getSiteUrl, type RuntimeEnvInput } from "./env.ts";
import type { InquiryRecord } from "./inquiries.ts";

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

export function notifyInquiry(env: RuntimeEnvInput | undefined, record: InquiryRecord) {
  return Effect.runPromise(
    Effect.tryPromise(async () => {
      const mail = extractEmailBinding(env);
      if (!mail) throw new Error("Missing email binding");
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
      await mail.send({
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
      });
    }).pipe(Effect.catch(() => Effect.logError("Inquiry saved but email notification failed."))),
  );
}
