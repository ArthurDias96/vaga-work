import type { Metadata } from "next";
import { Career } from "@/components/Career";

export const metadata: Metadata = { title: "Carreira · Radar de vagas" };

export default function Page() {
  return <Career />;
}
