import type { Metadata } from "next";
import ContygoLanding from "@/components/contygo/v7/ContygoLanding";

// The home page is public and indexable (26-11-2026: it still carried the «noindex» of its days as a preview, while the
// sitemap listed it first). Title and description are the site's own (app/layout.tsx).
export const metadata: Metadata = { alternates: { canonical: "/" } };
export default function Page() { return <ContygoLanding />; }
