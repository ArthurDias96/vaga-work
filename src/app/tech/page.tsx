import type { Metadata } from "next";
import { Tech } from "@/components/Tech";

export const metadata: Metadata = { title: "Tech · Radar de vagas" };

export default function Page() {
  return <Tech />;
}
