import { AdminShell } from "../../components/admin/AdminShell";
import { InquiryList } from "../../components/admin/InquiryList";
import { SeoHead } from "../../lib/SeoHead";

export default function AdminInquiriesPage() {
  return (
    <>
      <SeoHead
        title="Inquiries | Admin"
        description="Review and manage private travel inquiries submitted to Albatross Society."
        noindex
      />

      <AdminShell activePath="/admin/inquiries">
        <div class="admin-page-header">
          <div>
            <h1 class="admin-page-header__title">Private Inquiries</h1>
            <p class="admin-page-header__subtitle">
              Track consultation requests, update follow-up status, and record internal notes.
            </p>
          </div>
        </div>

        <InquiryList />
      </AdminShell>
    </>
  );
}
