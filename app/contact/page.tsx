import type { Metadata } from "next";
import PageBanner from "@/components/ui/PageBanner";
import ContactSection from "@/components/sections/ContactSection";
import { LOOKS } from "@/components/hero/data";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Reach the VESTRA New York atelier for sizing consultations, private fittings, order assistance, or press inquiries.",
};

export default function ContactPage() {
  return (
    <>
      <PageBanner
        eyebrow="Atelier"
        title="Contact VESTRA."
        subtitle="Write directly to our studio team for private fittings, garment measurements, or order guidance."
        crumb="Contact"
        image={LOOKS[5].src1080}
        isLook
        tag="New York · 04"
      />
      <ContactSection />
    </>
  );
}
