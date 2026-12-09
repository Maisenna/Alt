import type { Metadata } from "next";
import { Dashboard } from "@/components/Dashboard";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { scenario } from "@/content/scenario";

export const metadata: Metadata = {
  title: "Dashbord (demo) – droned",
  description: "Spill av en kampdag på et eksempelstadion: Remote ID, kamera og mikrofon i ett kart med varsler.",
};

export default function DashbordPage() {
  return (
    <>
      <Header current="/dashbord" />
      <main id="innhold">
        <Dashboard scenario={scenario} />
      </main>
      <Footer />
    </>
  );
}
