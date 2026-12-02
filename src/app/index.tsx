import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';

import { useServices } from '@/services/provider';

/** First launch goes to onboarding; afterwards straight to the path. */
export default function Index() {
  const { progress } = useServices();
  const [onboardingDone, setOnboardingDone] = useState<boolean | null>(null);
  useEffect(() => {
    progress.getSettings().then((s) => setOnboardingDone(s.onboardingDone));
  }, [progress]);
  if (onboardingDone === null) return null;
  return <Redirect href={onboardingDone ? '/(tabs)' : '/onboarding'} />;
}
