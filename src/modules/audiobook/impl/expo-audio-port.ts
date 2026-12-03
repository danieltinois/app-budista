import { type AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';

import type { AudioPort, Rate } from '@/modules/audiobook/api';

// expo-audio implementation of the audiobook sound. Lock-screen controls need
// exclusive audio ('doNotMix') while a chapter is open; the app goes back to
// mixing with other audio when the chapter is released.

function exclusive(active: boolean): void {
  setAudioModeAsync({
    playsInSilentMode: active,
    shouldPlayInBackground: active,
    interruptionMode: active ? 'doNotMix' : 'mixWithOthers',
  }).catch(() => undefined);
}

export function createExpoAudioPort(): AudioPort {
  let player: AudioPlayer | null = null;
  const listeners = new Set<(positionMs: number, finished: boolean) => void>();
  let subscription: { remove(): void } | null = null;

  return {
    open(source, meta) {
      exclusive(true);
      player = createAudioPlayer(source, { updateInterval: 500 });
      player.setActiveForLockScreen(true, { title: meta.title, artist: meta.artist });
      subscription = player.addListener('playbackStatusUpdate', (status) => {
        for (const l of listeners) l(Math.round(status.currentTime * 1000), status.didJustFinish);
      });
    },
    play() {
      player?.play();
    },
    pause() {
      player?.pause();
    },
    seekTo(positionMs) {
      void player?.seekTo(positionMs / 1000);
    },
    setRate(rate: Rate) {
      player?.setPlaybackRate(rate);
    },
    positionMs() {
      return Math.round((player?.currentTime ?? 0) * 1000);
    },
    durationMs() {
      return Math.round((player?.duration ?? 0) * 1000);
    },
    onTick(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    release() {
      subscription?.remove();
      subscription = null;
      player?.clearLockScreenControls();
      player?.remove();
      player = null;
      exclusive(false);
    },
  };
}
