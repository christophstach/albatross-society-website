import { AdminShell } from "../../../components/admin/AdminShell";
import { JourneyEditor } from "../../../components/admin/JourneyEditor";
import { SeoHead } from "../../../lib/SeoHead";
import { useOptionalNavigate } from "../../../lib/router-hooks";

export default function AdminNewJourneyPage() {
  const navigate = useOptionalNavigate();

  const handleSaved = (slug: string) => {
    const target = `/admin/journeys/${encodeURIComponent(slug)}`;
    if (navigate) {
      navigate(target);
    } else if (typeof window !== "undefined") {
      window.location.assign(target);
    }
  };

  return (
    <>
      <SeoHead
        title="New Journey | Admin"
        description="Create a new curated golf journey in the Albatross Society catalog."
        noindex
      />

      <AdminShell activePath="/admin/journeys/new">
        <div class="admin-page-header">
          <div>
            <h1 class="admin-page-header__title">New Journey</h1>
            <p class="admin-page-header__subtitle">
              Compose a new curated golf itinerary across English, Simplified Chinese, and
              Traditional Chinese.
            </p>
          </div>
          <a href="/admin" class="admin-btn admin-btn--secondary">
            Back to Dashboard
          </a>
        </div>

        <JourneyEditor mode="create" onSaved={handleSaved} />
      </AdminShell>
    </>
  );
}
