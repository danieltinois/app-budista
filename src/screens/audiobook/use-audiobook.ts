import { useEffect, useState } from 'react';

import type { PlayerSnapshot } from '@/modules/audiobook/api';
import { useServices } from '@/services/provider';

/** Live snapshot of the audiobook player. */
export function useAudiobook(): PlayerSnapshot {
  const { audiobook } = useServices();
  const [snapshot, setSnapshot] = useState(() => audiobook.snapshot());
  useEffect(() => audiobook.subscribe(setSnapshot), [audiobook]);
  return snapshot;
}
