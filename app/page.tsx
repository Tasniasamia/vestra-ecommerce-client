import Hero from "@/components/hero/Hero";
import AboutSection from "@/components/sections/AboutSection";
import Categories from "@/components/sections/Categories";
import AboutSphere from "@/components/sections/AboutSphere";
import FeaturedProducts from "@/components/sections/FeaturedProducts";
import HoodiesCollection from "@/components/sections/HoodiesCollection";
import ShoeShowcase from "@/components/sections/ShoeShowcase";
import FaqSection from "@/components/sections/FaqSection";
import ContactSection from "@/components/sections/ContactSection";

export default function Home() {
  return (
    <>
      <Hero />
      <AboutSection />
      <Categories />
      <FeaturedProducts />
      <HoodiesCollection />
      <ShoeShowcase />
      <AboutSphere />
      <FaqSection />
      <ContactSection />
    </>
  );
}
