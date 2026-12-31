import { Hero } from "../components/landing/Hero";
import { Features } from "../components/landing/Features";
import { Closing } from "../components/landing/Closing";

export function LandingPage() {
  return (
    <div className="overflow-x-clip bg-white">
      <Hero />
      <Features />
      <Closing />
    </div>
  );
}
