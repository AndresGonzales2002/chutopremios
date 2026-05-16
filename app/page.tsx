import HeroDuelo from "./components/HeroDuelo";
import ParticipaSection from "./components/ParticipaSection";
import NosotrosSection from "./components/NosotrosSection";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[#081826] text-white">
      <HeroDuelo />

      <ParticipaSection />

      <NosotrosSection />
    </main>
  );
}