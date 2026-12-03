import { useKeepAwake } from 'expo-keep-awake';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';

import type { BackgroundSound } from '@/modules/meditation/api';
import { Button, LotusIcon, Orb, Screen, Txt, useTheme } from '@/modules/ui/api';
import { clock } from '@/screens/copy';
import { useServices } from '@/services/provider';

const soundLabel: Record<BackgroundSound, string> = { silence: 'silêncio', rain: 'chuva', fire: 'fogueira' };

export default function MeditationRunning() {
  useKeepAwake();
  const params = useLocalSearchParams<{ minutes: string; sound: BackgroundSound }>();
  const minutes = Number(params.minutes) || 3;
  const sound: BackgroundSound = params.sound in soundLabel ? params.sound : 'silence';
  const { meditation, audio } = useServices();
  const { colors } = useTheme();
  const timer = useMemo(() => meditation.createTimer(minutes * 60), [meditation, minutes]);
  const startedAt = useRef(new Date());
  const saved = useRef(false);
  // Snapshot in state (not derived from the mutable timer) so every tick re-renders.
  const [snap, setSnap] = useState(() => timer.snapshot(Date.now()));
  const [counted, setCounted] = useState<boolean | null>(null);

  useEffect(() => {
    startedAt.current = new Date();
    timer.start(Date.now());
    audio.playBell();
    audio.startBackground(sound);
    const save = () => {
      if (saved.current) return;
      saved.current = true;
      audio.stopBackground();
      audio.playBell();
      const final = timer.snapshot(Date.now());
      meditation
        .saveSession({ startedAt: startedAt.current, plannedSeconds: minutes * 60, elapsedSeconds: final.elapsedSeconds, sound })
        .then(setCounted);
    };
    const id = setInterval(() => {
      const current = timer.snapshot(Date.now());
      setSnap(current);
      if (current.status === 'finished') save();
    }, 250);
    return () => {
      clearInterval(id);
      audio.endSession();
    };
  }, [timer, audio, meditation, minutes, sound]);

  const finished = snap.status === 'finished';

  function end() {
    timer.stop(Date.now());
    setSnap(timer.snapshot(Date.now()));
  }

  if (finished) {
    return (
      <Screen>
        <View style={{ flex: 1, alignItems: 'center', paddingHorizontal: 28, paddingTop: 72 }} testID="meditation-done">
          <Orb size={220} core={110} breathing>
            <LotusIcon size={54} color={colors.onNode} />
          </Orb>
          <Txt variant="display" center style={{ marginTop: 28 }}>
            Que bom que você sentou
          </Txt>
          <Txt variant="quote" color="muted" center style={{ fontSize: 18, marginTop: 4 }}>
            {counted === false ? 'Cada minuto conta. Volte quando quiser.' : `${clock(snap.elapsedSeconds)} de prática nesta sessão.`}
          </Txt>
        </View>
        <View style={{ paddingHorizontal: 24, paddingBottom: 16 }}>
          <Button label="Voltar" onPress={() => router.back()} testID="meditation-back" />
        </View>
      </Screen>
    );
  }

  const paused = snap.status === 'paused';
  return (
    <Screen>
      <View style={{ flex: 1, alignItems: 'center', paddingTop: 60 }}>
        <Orb size={300} core={170} breathing={!paused}>
          <Txt variant="number" color="onNode" style={{ fontSize: 44, lineHeight: 52 }} testID="meditation-clock">
            {clock(snap.remainingSeconds)}
          </Txt>
          <Txt variant="quote" color="onNode" style={{ fontSize: 17, lineHeight: 22, opacity: 0.85 }}>
            {paused ? 'em pausa' : soundLabel[sound]}
          </Txt>
        </Orb>
        <Txt variant="serif" center style={{ marginTop: 30, paddingHorizontal: 40 }}>
          Quando a mente se distrair, volte com gentileza.
        </Txt>
      </View>
      <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 24, paddingBottom: 16 }}>
        <Button
          label={paused ? 'Retomar' : 'Pausar'}
          kind="secondary"
          style={{ flex: 1 }}
          testID="meditation-pause"
          onPress={() => {
            if (paused) {
              timer.resume(Date.now());
              audio.startBackground(sound);
            } else {
              timer.pause(Date.now());
              audio.stopBackground();
            }
            setSnap(timer.snapshot(Date.now()));
          }}
        />
        <Button label="Encerrar" kind="ghost" style={{ flex: 1 }} onPress={end} testID="meditation-end" />
      </View>
    </Screen>
  );
}
