import type { Metadata } from "next";
import { Interview } from "@/components/Interview";

export const metadata: Metadata = { title: "Entrevista · Radar de vagas" };

export default function Page() {
  return <Interview />;
}
