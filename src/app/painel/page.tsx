import type { Metadata } from "next";
import { Dashboard } from "@/components/Dashboard";

export const metadata: Metadata = { title: "Painel · Radar de vagas" };

export default function Page() {
  return <Dashboard />;
}
