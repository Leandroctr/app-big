import type { Metadata } from "next";
import { getAdminBrand } from "@/lib/admin-brand.server";
import "./premium.css";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const brand = await getAdminBrand();
  return { title: `Administração | ${brand.name}`, icons: { icon: brand.favicon ?? [] } };
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className="admin-premium">{children}</div>;
}
