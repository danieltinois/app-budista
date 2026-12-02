import { openDatabaseAsync } from 'expo-sqlite';
import { createContext, type ReactNode, useContext, useEffect, useState } from 'react';

import { systemClock } from '@/lib/clock';
import type { MeditationAudio } from '@/modules/meditation/api';
import { createMeditationAudio } from '@/modules/meditation/impl/audio';

import { createServices, type Services } from './index';

export type AppServices = Services & { audio: MeditationAudio };

const ServicesContext = createContext<AppServices | null>(null);

const databaseName = 'budismo.db';

/** Opens the on-device database once and exposes the module APIs to the screens. */
export function ServicesProvider({ children, fallback }: { children: ReactNode; fallback?: ReactNode }) {
  const [services, setServices] = useState<AppServices | null>(null);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const db = await openDatabaseAsync(databaseName);
      const created = await createServices(db, systemClock);
      if (!cancelled) setServices({ ...created, audio: createMeditationAudio() });
    })().catch((e: unknown) => {
      if (!cancelled) setError(e instanceof Error ? e : new Error(String(e)));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) throw error;
  if (!services) return <>{fallback ?? null}</>;
  return <ServicesContext.Provider value={services}>{children}</ServicesContext.Provider>;
}

export function useServices(): AppServices {
  const services = useContext(ServicesContext);
  if (!services) throw new Error('useServices must be used inside <ServicesProvider>');
  return services;
}
