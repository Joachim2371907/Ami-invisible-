import type { Metadata } from "next";
import { CreateWizard } from "@/components/CreateWizard";

export const metadata: Metadata = { title: "Créer un groupe – Ami Invisible" };

export default function CreatePage() {
  return <CreateWizard />;
}
