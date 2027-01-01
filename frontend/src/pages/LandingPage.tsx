import { Hero } from "../components/landing/Hero";
import { FeaturesBento } from "../components/landing/FeaturesBento";
import { Closing } from "../components/landing/Closing";
import { useTitle } from "../hooks/useTitle";

export function LandingPage() {
  useTitle();
  return (
    <div className="overflow-x-clip bg-white">
      <Hero />
      <FeaturesBento />
      <Closing />
    </div>
  );
}
