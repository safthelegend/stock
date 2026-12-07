/* Review now lives in the member portal. This keeps old /admin links
   working (a static export can't redirect on the server). */
import type { Metadata } from "next";
import AdminRedirect from "@/components/portal/AdminRedirect";

export const metadata: Metadata = {
  title: { absolute: "Moved: Stock The Block" },
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <>
      {/* No-JS fallback, as admin.html had (React hoists it into <head>). */}
      <meta httpEquiv="refresh" content="0; url=/members#review" />
      <AdminRedirect />
    </>
  );
}
