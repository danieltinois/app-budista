// Silent stand-in for src/modules/ui/impl/feel.ts (sounds and haptics).
const noop = () => undefined;
export const feel = { tap: noop, correct: noop, gentle: noop, complete: noop };
