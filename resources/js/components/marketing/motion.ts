/** Shared motion presets so every reveal on the public site moves the same way. */
export const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

/** Spread onto any motion element: fades and lifts it in the first time it scrolls into view. */
export function revealProps(delay = 0, y = 28) {
    return {
        initial: { opacity: 0, y },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, margin: '0px 0px -10% 0px' },
        transition: { duration: 0.8, delay, ease: EASE_OUT },
    } as const;
}
