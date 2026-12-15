import type { Metadata } from "next";
import PageBanner from "@/components/ui/PageBanner";
import FaqSection from "@/components/sections/FaqSection";
import ContactSection from "@/components/sections/ContactSection";
import { LOOKS } from "@/components/hero/data";
import AboutSection from "@/components/sections/AboutSection";

export const metadata: Metadata = {
  title: "About",
  description:
    "Discover VESTRA — quiet luxury menswear outerwear shaped by architectural proportion and European materiality.",
};

export default function AboutPage() {
  return (
    <>
      <PageBanner
        eyebrow="About VESTRA"
        title="Modern Outerwear House."
        subtitle="Born in overcast studio light — pairing heavyweight European mills with disciplined architectural tailoring."
        crumb="About"
        image={LOOKS[0].src1080}
        isLook
        tag="Atelier · 01"
      />
      <AboutSection />
      <FaqSection />
      <ContactSection />
    </>
  );
}
