import { VanillaMachine as Machine } from '@zag-js/vanilla';
import type { HydrationEntry } from 'html-primitives';
import type { Markers } from './lib/markers';

declare global {
    interface Window {
        /** What Fluid adds to the hydration data of html-primitives, see `getFluidPrimitives()`. */
        FluidPrimitives: {
            globals?: FluidPrimitivesGlobals;
            nestedComponents?: {
                [scopeId: string]: NestedComponentEntry[];
            };
        };
    }
}

/** A root component PHP rendered inside a `ui:template`. */
export interface NestedComponentEntry {
    /**
     * The nested component's own hydration registry key, "namespace:clientBaseName" (e.g.
     * "primitives:field") - a single opaque, round-tripped string, never parsed/indexed as an
     * object path the way `hydrationData`/`componentInstances` are.
     */
    name: string;
    /** Its bare root id, without a namespace prefix: the `id` of its `Markers`. */
    id: string;
}

/** @internal */
export interface ComponentInterface<Api> {
    document: Document;
    machine: Machine<any>;
    api: Api;
    markers: Markers;

    init(): void;
    destroy(): void;
    render(): void;
}

/**
 * The hydration entry of one component instance, as PHP renders it for `mountAll()` and `mount()`:
 * The entry of html-primitives with the props Fluid writes.
 */
export type ComponentHydrationData = HydrationEntry & {
    props: {
        id: string;
        ids: { [key: string]: string };
        [key: string]: unknown;
    };
};

/**
 * Types the `props` of `mountAll()` and `mount()` per component. It is empty on purpose: a project
 * fills it with its own generated types, keyed by the namespaced name used at the call site.
 * A component that is not in it gets the untyped `props` of `ComponentHydrationData`.
 *
 * @example
 * ```typescript
 * declare module 'fluid-primitives' {
 *     interface HydrationPropsRegistry {
 *         'ui:select': SelectHydrationProps;
 *     }
 * }
 * ```
 */
export interface HydrationPropsRegistry {}

/**
 * Overrides the type of the props whose shape changes through a registered client prop converter,
 * for example the `collection` of a Select: JSON on the wire, a `ListCollection` once converted.
 * It is keyed by the bare component name. Derive each entry from the converters with
 * `ConverterMachineProps` instead of typing it by hand.
 */
export interface HydrationPropsOverrides {}

/** @internal */
export type KnownComponentName = Extract<keyof HydrationPropsRegistry, string>;

/**
 * `K` with any `"namespace:"` prefix stripped (e.g. `"ui:select"` -> `"select"`) - converters (see
 * `client-prop-converters.ts`) are registered once per TS class under its own bare name,
 * independent of which namespace ends up mounting it, so {@see HydrationPropsOverrides} stays
 * bare-keyed even though {@see HydrationPropsRegistry} itself is namespaced.
 */
type BareComponentName<K extends string> = K extends `${string}:${infer BaseName}` ? BaseName : K;

type PickOverride<K extends string> =
    BareComponentName<K> extends keyof HydrationPropsOverrides
        ? HydrationPropsOverrides[BareComponentName<K>]
        : object;

/**
 * The `props` type of the callback of `mountAll()` and `mount()` for the component name `K`: its
 * entry in `HydrationPropsRegistry`, with the props that have a converter replaced by their
 * `HydrationPropsOverrides`. A name that is not in the registry gets the untyped props.
 */
export type HydrationPropsFor<K extends string> = K extends keyof HydrationPropsRegistry
    ? Omit<HydrationPropsRegistry[K], keyof PickOverride<K>> & PickOverride<K>
    : ComponentHydrationData['props'];

/**
 * The globals the server renders into the hydration data of the page: the getters of the global context
 * marked `#[ExposeToClient]`. `locale` and `debug` come from the library, the rest from the project.
 */
export interface FluidPrimitivesGlobals {
    /** The language of the site as a BCP 47 tag (`de-DE`), missing on a page rendered without a request. */
    locale?: string;
    /**
     * Whether TYPO3's Application Context is development (see `GlobalContext::getDebug()`). Gates the
     * client's dev-only warnings (`devWarn()`), which never run unless this is true. Nothing for a
     * consumer to configure, and nothing is stripped from the production bundle either way.
     */
    debug?: boolean;
    [key: string]: unknown;
}
