import { useI18n } from "../i18n";

export function ConciergeChannels() {
  const { t } = useI18n();

  return (
    <div class="concierge-channels">
      <a class="concierge-channel" href={`mailto:${t("concierge.email.value")}`}>
        <span class="concierge-channel__label">{t("concierge.email.label")}</span>
        <span class="concierge-channel__value">{t("concierge.email.value")}</span>
        <span class="concierge-channel__note">{t("concierge.email.note")}</span>
      </a>

      <a
        class="concierge-channel"
        href="https://wa.me/34910000000"
        target="_blank"
        rel="noopener noreferrer"
      >
        <span class="concierge-channel__label">{t("concierge.whatsapp.label")}</span>
        <span class="concierge-channel__value">{t("concierge.whatsapp.value")}</span>
        <span class="concierge-channel__note">{t("concierge.whatsapp.note")}</span>
      </a>

      <div class="concierge-channel">
        <span class="concierge-channel__label">{t("concierge.wechat.label")}</span>
        <span class="concierge-channel__value">{t("concierge.wechat.value")}</span>
        <span class="concierge-channel__note">{t("concierge.wechat.note")}</span>
      </div>
    </div>
  );
}
