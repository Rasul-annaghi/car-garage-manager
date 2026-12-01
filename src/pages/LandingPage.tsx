import { useAuth } from '../context/AuthContext';
import { FirebaseSetupBanner } from '../components/FirebaseSetupBanner';
import { LandingHeader } from '../components/LandingHeader';
import { HeroSection } from '../components/HeroSection';
import { FeaturesSection } from '../components/FeaturesSection';

export function LandingPage() {
  const { isConfigured } = useAuth();

  return (
    <div className="relative min-h-[100svh] bg-[#0B0B0D] text-white">
      {!isConfigured && (
        <div className="relative z-50">
          <FirebaseSetupBanner />
        </div>
      )}
      <LandingHeader />
      <main>
        <HeroSection />
        <FeaturesSection />
      </main>
    </div>
  );
}
