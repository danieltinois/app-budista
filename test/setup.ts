// Calm motion (Reanimated) is swapped for static views in tests: Reanimated 4
// only runs in Jest with a DOM environment, and tests check behavior, not motion.
jest.mock('@/modules/ui/impl/motion', () => jest.requireActual('./motion-mock'));
// Sounds and haptics need native modules; tests run them as no-ops.
jest.mock('@/modules/ui/impl/feel', () => jest.requireActual('./feel-mock'));
