import { type AudioPlayer, createAudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';

// Small cozy cues: a quiet sound plus a light haptic. Sounds follow the
// iPhone silent switch (the meditation turns silent-mode playback on only
// while a session runs, see meditation/impl/audio.ts).

type Cue = 'tap' | 'correct' | 'gentle' | 'complete';

const sources: Record<Cue, number> = {
  tap: require('../../../../assets/sounds/ui-tap.m4a'),
  correct: require('../../../../assets/sounds/ui-correct.m4a'),
  gentle: require('../../../../assets/sounds/ui-gentle.m4a'),
  complete: require('../../../../assets/sounds/ui-complete.m4a'),
};

const volume: Record<Cue, number> = { tap: 0.5, correct: 0.6, gentle: 0.5, complete: 0.7 };

const players: Partial<Record<Cue, AudioPlayer>> = {};

function play(cue: Cue): void {
  try {
    const player = (players[cue] ??= createAudioPlayer(sources[cue]));
    player.volume = volume[cue];
    player
      .seekTo(0)
      .then(() => player.play())
      .catch(() => undefined);
  } catch {
    // A missing sound must never break an interaction.
  }
}

function haptic(run: () => Promise<void>): void {
  run().catch(() => undefined);
}

export const feel = {
  tap() {
    play('tap');
    haptic(() => Haptics.selectionAsync());
  },
  correct() {
    play('correct');
    haptic(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
  },
  gentle() {
    play('gentle');
    haptic(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft));
  },
  complete() {
    play('complete');
    haptic(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
  },
};
