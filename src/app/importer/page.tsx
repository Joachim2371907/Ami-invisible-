import type { Metadata } from "next";
import { ImportForm } from "@/components/ImportForm";

export const metadata: Metadata = { title: "Importer un tirage – Ami Invisible" };

export default function ImportPage() {
  return <ImportForm />;
}
