import { Link, useNavigate } from "@tanstack/solid-router";
import { JourneyEditor } from "../../../components/admin/JourneyEditor";
import { SeoHead } from "../../../lib/SeoHead";

export default function AdminNewJourneyPage() {
  const navigate = useNavigate();

  const handleSaved = (slug: string) => {
    void navigate({ to: "/admin/journeys/$slug", params: { slug } });
  };

  return (
    <>
      <SeoHead
        title="New Journey | Admin"
        description="Create a new curated golf journey in the Albatross Society catalog."
        noindex
      />

      <div class="admin-page-header">
        <div>
          <h1 class="admin-page-header__title">New Journey</h1>
          <p class="admin-page-header__subtitle">
            Compose a new curated golf itinerary across English, Simplified Chinese, and Traditional
            Chinese.
          </p>
        </div>
        <Link to="/admin" activeOptions={{ exact: true }} class="admin-btn admin-btn--secondary">
          Back to Dashboard
        </Link>
      </div>

      <JourneyEditor mode="create" onSaved={handleSaved} />
    </>
  );
}
