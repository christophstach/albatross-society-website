import { For } from "solid-js";
import { useI18n, type TranslationKey } from "../i18n";

interface DirectoryRowData {
  readonly id: string;
  readonly regionKey: TranslationKey;
  readonly coursesKey: TranslationKey;
  readonly awayKey: TranslationKey;
  readonly staysKey: TranslationKey;
}

const DIRECTORY_ROWS: readonly DirectoryRowData[] = [
  {
    id: "lisbon",
    regionKey: "directory.rows.lisbon.region",
    coursesKey: "directory.rows.lisbon.courses",
    awayKey: "directory.rows.lisbon.away",
    staysKey: "directory.rows.lisbon.stays",
  },
  {
    id: "comporta",
    regionKey: "directory.rows.comporta.region",
    coursesKey: "directory.rows.comporta.courses",
    awayKey: "directory.rows.comporta.away",
    staysKey: "directory.rows.comporta.stays",
  },
  {
    id: "andalusia",
    regionKey: "directory.rows.andalusia.region",
    coursesKey: "directory.rows.andalusia.courses",
    awayKey: "directory.rows.andalusia.away",
    staysKey: "directory.rows.andalusia.stays",
  },
  {
    id: "valencia",
    regionKey: "directory.rows.valencia.region",
    coursesKey: "directory.rows.valencia.courses",
    awayKey: "directory.rows.valencia.away",
    staysKey: "directory.rows.valencia.stays",
  },
];

export interface IberiaDirectoryProps {
  readonly headingId?: string;
  readonly sectionClass?: string;
}

export function IberiaDirectory(props: IberiaDirectoryProps) {
  const { t } = useI18n();
  const headingId = () => props.headingId ?? "iberia-directory-heading";

  return (
    <section
      class={props.sectionClass ? `section ${props.sectionClass}` : "section"}
      aria-labelledby={headingId()}
    >
      <div class="container">
        <div class="editorial-section-head">
          <div>
            <span class="eyebrow">{t("directory.eyebrow")}</span>
            <h2 id={headingId()} class="section-heading">
              {t("directory.heading")}
            </h2>
          </div>
          <p class="section-lead">{t("directory.lead")}</p>
        </div>

        <div class="directory-table">
          <div class="directory-table__header" aria-hidden="true">
            <span>{t("directory.colRegion")}</span>
            <span>{t("directory.colCourses")}</span>
            <span>{t("directory.colAwayFromGolf")}</span>
            <span>{t("directory.colStays")}</span>
          </div>

          <For each={DIRECTORY_ROWS}>
            {(row) => (
              <div class="directory-table__row">
                <div class="directory-table__cell directory-table__cell--region">
                  <span class="directory-table__mobile-label">{t("directory.colRegion")}</span>
                  <h3 class="directory-table__region">{t(row.regionKey)}</h3>
                </div>
                <div class="directory-table__cell">
                  <span class="directory-table__mobile-label">{t("directory.colCourses")}</span>
                  <p class="directory-table__value directory-table__value--courses">
                    {t(row.coursesKey)}
                  </p>
                </div>
                <div class="directory-table__cell">
                  <span class="directory-table__mobile-label">
                    {t("directory.colAwayFromGolf")}
                  </span>
                  <p class="directory-table__value">{t(row.awayKey)}</p>
                </div>
                <div class="directory-table__cell">
                  <span class="directory-table__mobile-label">{t("directory.colStays")}</span>
                  <p class="directory-table__value">{t(row.staysKey)}</p>
                </div>
              </div>
            )}
          </For>
        </div>
      </div>
    </section>
  );
}
