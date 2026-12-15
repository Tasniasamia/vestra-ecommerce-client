import type { Metadata } from "next";
import PageBanner from "@/components/ui/PageBanner";
import FaqSection from "@/components/sections/FaqSection";
import ContactSection from "@/components/sections/ContactSection";
import { LOOKS } from "@/components/hero/data";

export const metadata: Metadata = {
  title: "FAQ",
  description:
    "Answers to common questions about VESTRA sizing, fabrics, express shipping, garment care, and 30-day returns.",
};

export default function FaqPage() {
  return (
    <>
      <PageBanner
        eyebrow="Client Care"
        title="Frequently Asked Questions."
        subtitle="Everything you need to know about VESTRA fit blocks, fabric care, international delivery, and archive editions."
        crumb="FAQ"
        image={LOOKS[2].src1080}
        isLook
        tag="Client Care · 03"
      />
      <FaqSection />
      <ContactSection />
    </>
  );
}
