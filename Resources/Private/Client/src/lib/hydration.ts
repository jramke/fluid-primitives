import { debug, getHydrationData as hydrationDataOf, type HydrationEntry } from 'html-primitives';
import type {
    FluidPrimitivesGlobals,
    HydrationProps,
    HydrationPropsOf,
    NestedComponentEntry,
} from '../types';
import { parseNamespacedComponentName } from './component-name';

// The entries of the components are the hydration data block of html-primitives. The globals and the
// nested components of the page are Fluid's own, in a block of their own: one per rendering pass,
// as a page from the page cache has one of its cached content and one of the uncached (USER_INT).
const FLUID_DATA_SELECTOR = 'script[type="application/json"][data-fluid-primitives]';

/**
 * @internal
 *
 * The globals and nested components of the page: reads the Fluid blocks that arrived since the last
 * call and removes them, so a block that Turbo merges into the head is read once. A `debug` global in
 * one turns the checks of html-primitives on or off, which otherwise follow the build (`NODE_ENV`).
 */
export function getFluidPrimitives(): Window['FluidPrimitives'] {
    const target = (window.FluidPrimitives ??= { nestedComponents: {} });
    for (const block of document.querySelectorAll<HTMLScriptElement>(FLUID_DATA_SELECTOR)) {
        // removed first, so a block that does not parse is not read again with every later change
        block.remove();
        let data;
        try {
            data = JSON.parse(block.textContent || '{}');
        } catch (error) {
            console.error('[fluid-primitives] A data block is no valid JSON.', error);
            continue;
        }
        if (data.globals)
            target.globals = { ...target.globals, ...data.globals } as FluidPrimitivesGlobals;
        target.nestedComponents = { ...target.nestedComponents, ...data.nestedComponents };
        if (typeof data.globals?.debug === 'boolean') debug(data.globals.debug);
    }
    return target;
}

/**
 * The hydration data of a component, by root id, or of one instance. The record is the live one of
 * html-primitives: an entry added to it mounts like one from the server.
 *
 * @param component - The namespaced name, e.g. `ui:select`.
 * @param id - The root id of one instance.
 */
export function getHydrationData<K extends keyof HydrationProps>(
    component: K
): Record<string, HydrationEntry<HydrationPropsOf<K>>>;
export function getHydrationData<K extends keyof HydrationProps>(
    component: K,
    id: string
): HydrationEntry<HydrationPropsOf<K>> | null;
export function getHydrationData(component: string): Record<string, HydrationEntry>;
export function getHydrationData(component: string, id: string): HydrationEntry | null;
export function getHydrationData(component: string, id?: string) {
    parseNamespacedComponentName(component);
    return id === undefined ? hydrationDataOf(component) : (hydrationDataOf(component, id) ?? null);
}

/**
 * @internal
 *
 * Root components PHP found nested inside the tracked scope `scopeId` (a `ui:template` stencil's
 * own id, or a FieldArray row's own id) - see `HydrationRegistry::recordNestedComponent()`'s own
 * docblock for why this is authoritative, PHP-recorded data rather than something inferred from
 * scanning rendered DOM shape (which can't find a component that renders no DOM element of its own,
 * e.g. `Dialog`'s `Root`, or whose content has since portaled elsewhere).
 */
export function getNestedComponents(scopeId: string): NestedComponentEntry[] {
    return getFluidPrimitives().nestedComponents?.[scopeId] ?? [];
}

/**
 * The request-wide values the server rendered into the page: `locale`, `debug` and whatever the
 * project's global context exposes with `#[ExposeToClient]`.
 *
 * @returns The globals, or `null` when the page has none: the server only writes hydration data when a
 * component hydrates or a global was read while rendering.
 */
export function getGlobals(): FluidPrimitivesGlobals | null {
    const globals = getFluidPrimitives().globals;

    if (!globals || typeof globals !== 'object') {
        return null;
    }

    return globals;
}

/**
 * Reads one global by its dot path, e.g. `getGlobal('lightbox.icons')`. A key that literally contains a
 * dot wins over the nested lookup. Walks objects and arrays and never throws: a missing segment, or a
 * page without globals, gives `fallback` (or `undefined` without one).
 *
 * @param path - The name of the global, with `.` between nesting levels.
 * @param fallback - Returned when the global does not exist.
 */
export function getGlobal<T = unknown>(path: string): T | undefined;
export function getGlobal<T>(path: string, fallback: T): T;
export function getGlobal<T>(path: string, fallback?: T): T | undefined {
    const globals = getGlobals();
    if (!globals) {
        return fallback;
    }

    if (Object.hasOwn(globals, path)) {
        return globals[path] as T;
    }

    let current: unknown = globals;
    for (const segment of path.split('.')) {
        if (current === null || typeof current !== 'object' || !Object.hasOwn(current, segment)) {
            return fallback;
        }
        current = (current as Record<string, unknown>)[segment];
    }

    return current as T;
}
