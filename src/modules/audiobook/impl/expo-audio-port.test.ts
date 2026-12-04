import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';

import { createExpoAudioPort } from './expo-audio-port';

const mockNative = {
  setActiveForLockScreen: jest.fn(),
  addListener: jest.fn(),
  play: jest.fn(),
  pause: jest.fn(),
  seekTo: jest.fn(async () => undefined),
  setPlaybackRate: jest.fn(),
  clearLockScreenControls: jest.fn(),
  remove: jest.fn(),
};

jest.mock('expo-audio', () => ({
  createAudioPlayer: jest.fn(() => mockNative),
  setAudioModeAsync: jest.fn(async () => undefined),
}));

const mode = setAudioModeAsync as jest.Mock;

beforeEach(() => {
  jest.clearAllMocks();
  mockNative.addListener.mockReturnValue({ remove: jest.fn() });
});

describe('expo audio port', () => {
  it('shows ±15 s on the lock screen', () => {
    createExpoAudioPort().open(7, { title: 'T', artist: 'A' });
    expect(createAudioPlayer).toHaveBeenCalledWith(7, expect.anything());
    expect(mockNative.setActiveForLockScreen).toHaveBeenCalledWith(
      true,
      { title: 'T', artist: 'A' },
      { showSeekForward: true, showSeekBackward: true, seekForwardIntervalSeconds: 15, seekBackwardIntervalSeconds: 15 },
    );
  });

  it('takes the audio session back on every play (meditation may have changed it)', () => {
    const port = createExpoAudioPort();
    port.open(7, { title: 'T', artist: 'A' });
    mode.mockClear();
    port.play();
    expect(mode).toHaveBeenCalledWith({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix' });
    expect(mockNative.play).toHaveBeenCalled();
  });

  it('reports the native playing state on each update', () => {
    const port = createExpoAudioPort();
    port.open(7, { title: 'T', artist: 'A' });
    const listener = jest.fn();
    port.onTick(listener);
    const onStatus = mockNative.addListener.mock.calls[0][1];
    onStatus({ currentTime: 12.3456, didJustFinish: false, playing: false });
    expect(listener).toHaveBeenCalledWith(12346, false, false);
  });
});
