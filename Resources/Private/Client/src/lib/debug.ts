import { getGlobal } from './hydration';

/** @internal Warns the developer in the console, but only with the `debug` global. */
export function warn(message: string): void {
    if (getGlobal('debug') === true) console.warn(`[fluid-primitives] ${message}`);
}
