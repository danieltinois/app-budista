import { type AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';

import type { BackgroundSound, MeditationAudio } from '@/modules/meditation/api';

const loops: Record<Exclude<BackgroundSound, 'silence'>, number> = {
  rain: require('../../../../assets/sounds/rain.m4a'),
  fire: require('../../../../assets/sounds/fire.m4a'),
};

function sessionMode(active: boolean): void {
  setAudioModeAsync({ playsInSilentMode: active, interruptionMode: 'mixWithOthers', shouldPlayInBackground: active }).catch(
    () => undefined,
  );
}

/** expo-audio implementation. Silent-mode playback is on only during a session. */
export function createMeditationAudio(): MeditationAudio {
  let bell: AudioPlayer | null = null;
  let background: AudioPlayer | null = null;
  let session = 0;
  sessionMode(false);
  const begin = () => {
    session += 1;
    sessionMode(true);
  };

  return {
    playBell() {
      begin();
      bell ??= createAudioPlayer(require('../../../../assets/sounds/bell.m4a'));
      void bell.seekTo(0).then(() => bell?.play());
    },
    startBackground(sound) {
      background?.remove();
      background = null;
      if (sound === 'silence') return;
      begin();
      background = createAudioPlayer(loops[sound]);
      background.loop = true;
      background.volume = 0.6;
      background.play();
    },
    stopBackground() {
      background?.pause();
      background?.remove();
      background = null;
    },
    endSession() {
      background?.pause();
      background?.remove();
      background = null;
      // Let the closing bell ring out before following the silent switch again,
      // unless another session started meanwhile.
      const ended = session;
      setTimeout(() => {
        if (session === ended) sessionMode(false);
      }, 15000);
    },
  };
}
