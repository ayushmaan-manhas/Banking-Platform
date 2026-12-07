import type Lenis from 'lenis';

/**
 * The public site's Lenis instance (created by PublicLayout). Kept in a module so any
 * component can scroll smoothly or pause scrolling without prop drilling.
 */
let lenis: Lenis | null = null;

export function setLenis(instance: Lenis | null): void {
    lenis = instance;
}

export function getLenis(): Lenis | null {
    return lenis;
}

/** Scroll to "#some-id" (minus the fixed nav) or to a pixel offset; native fallback without Lenis. */
export function scrollToTarget(target: string | number, offset = -96): void {
    if (typeof target === 'number') {
        if (lenis) lenis.scrollTo(target);
        else window.scrollTo({ top: target, behavior: 'smooth' });
        return;
    }

    const el = document.querySelector<HTMLElement>(target);
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { offset });
    else window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + offset, behavior: 'smooth' });
}

/** Freeze page scrolling (mobile menu open) and release it again. */
export function lockScroll(locked: boolean): void {
    if (locked) lenis?.stop();
    else lenis?.start();
    document.documentElement.style.overflow = locked ? 'hidden' : '';
}
