import type { Metadata } from "next";
import AdminApp from "@/components/admin/AdminApp";

export const metadata: Metadata = {
  title: "Admin — Maya Medical Store",
  robots: { index: false, follow: false, nocache: true },
  referrer: "no-referrer",
};

export default function AdminPage() {
  return <AdminApp />;
}
