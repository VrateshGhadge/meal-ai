import { Hero } from "../components/landing/Hero";
import { FeaturesBento } from "../components/landing/FeaturesBento";
import { Closing } from "../components/landing/Closing";

export function LandingPage() {
  return (
    <div className="overflow-x-clip bg-white">
      <Hero />
      {/* The grid before the bento is still in landing/Features.tsx. Swap it in here to go back. */}
      <FeaturesBento />
      <Closing />
    </div>
  );
}
