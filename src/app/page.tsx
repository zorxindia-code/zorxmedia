import { Fan } from "@/components/home/Fan";
import { Featured } from "@/components/home/Featured";
import { ServiceRows } from "@/components/home/ServiceRows";
import { Hero } from "@/components/hero/Hero";
import { CallToAction } from "@/components/site/CallToAction";

export default function Home() {
  return (
    <main>
      <Hero />
      <ServiceRows />
      <Featured />
      <Fan />
      <CallToAction title="Got something worth filming?" sticker="lowrider" />
    </main>
  );
}
