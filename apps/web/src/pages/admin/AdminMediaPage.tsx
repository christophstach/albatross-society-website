import { AdminShell } from "../../components/admin/AdminShell";
import { MediaManager } from "../../components/admin/MediaManager";
import { SeoHead } from "../../lib/SeoHead";

export default function AdminMediaPage() {
  return (
    <>
      <SeoHead
        title="Media & Images | Admin"
        description="Manage site-wide photography slots and the Cloudflare R2 media library for Albatross Society."
        noindex
      />

      <AdminShell activePath="/admin/media">
        <div class="admin-page-header">
          <div>
            <h1 class="admin-page-header__title">Media &amp; Images</h1>
            <p class="admin-page-header__subtitle">
              Customize site-wide editorial slots and upload or manage assets in your R2 media
              library.
            </p>
          </div>
        </div>

        <MediaManager />
      </AdminShell>
    </>
  );
}
