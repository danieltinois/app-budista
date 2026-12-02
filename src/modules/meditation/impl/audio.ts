import { type AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';

import type { BackgroundSound, MeditationAudio } from '@/modules/meditation/api';

const loops: Record<Exclude<BackgroundSound, 'silence'>, number> = {
  rain: require('../../../../assets/sounds/rain.m4a'),
  fire: require('../../../../assets/sounds/fire.m4a'),
};

/** expo-audio implementation. Sounds play even with the iPhone on silent mode. */
export function createMeditationAudio(): MeditationAudio {
  let bell: AudioPlayer | null = null;
  let background: AudioPlayer | null = null;
  void setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'mixWithOthers', shouldPlayInBackground: true });

  return {
    playBell() {
      bell ??= createAudioPlayer(require('../../../../assets/sounds/bell.m4a'));
      void bell.seekTo(0).then(() => bell?.play());
    },
    startBackground(sound) {
      background?.remove();
      background = null;
      if (sound === 'silence') return;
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
  };
}
