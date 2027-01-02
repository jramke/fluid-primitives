import { VanillaMachine as Machine } from '@zag-js/vanilla';
import type {
    HydrationPropsOf as BaseHydrationPropsOf,
    ComponentClass,
    HydrationEntry,
} from 'html-primitives';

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
     * The nested component's own hydration registry key, "namespace:baseName" (e.g.
     * "primitives:numberInput") - a single opaque, round-tripped string, never parsed/indexed as an
     * object path the way `hydrationData`/`componentInstances` are.
     */
    name: string;
    /** Its bare root id, without a namespace prefix. */
    id: string;
}

/** @internal */
export interface ComponentInterface<Api> {
    document: Document;
    machine: Machine<any>;
    api: Api;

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
 * The props of your own components, by the name you mount, such as `ui:storeMap`. It is empty:
 * `vendor/bin/typo3 ui:types` fills it from the `ui:prop client="{true}"` of your templates and the
 * `#[ExposeToClient]` getters of your contexts. A name that is not in it has untyped props.
 *
 * @example
 * ```typescript
 * declare module 'fluid-primitives' {
 *     interface HydrationProps {
 *         'ui:storeMap': { zoom?: number };
 *     }
 * }
 * ```
 */
export interface HydrationProps {}

/**
 * The props the page has for a component: for a class such as `typeof Select` the ones its constructor
 * takes, without the functions, and for a name the ones in `HydrationProps`.
 */
export type HydrationPropsOf<T extends ComponentClass | string> = T extends keyof HydrationProps
    ? { id: string; ids: Record<string, string> } & HydrationProps[T]
    : BaseHydrationPropsOf<T>;

/**
 * @internal
 *
 * The props of a class mounted as `K`, and the ones the template of `K` adds. A prop both have keeps the
 * type of the class, unless the template declares it again with another one.
 */
export type MountedPropsOf<
    K extends string,
    T extends ComponentClass,
> = K extends keyof HydrationProps
    ? Omit<HydrationPropsOf<T>, keyof HydrationProps[K]> & {
          [P in keyof HydrationProps[K]]: P extends keyof HydrationPropsOf<T>
              ? Exclude<HydrationPropsOf<T>[P], undefined> extends HydrationProps[K][P]
                  ? Exclude<HydrationPropsOf<T>[P], undefined>
                  : HydrationProps[K][P]
              : HydrationProps[K][P];
      }
    : HydrationPropsOf<T>;

/**
 * The globals the server renders into the hydration data of the page: the getters of the global context
 * marked `#[ExposeToClient]`. `locale` and `debug` come from the library, the rest from the project.
 */
export interface FluidPrimitivesGlobals {
    /** The language of the site as a BCP 47 tag (`de-DE`), missing on a page rendered without a request. */
    locale?: string;
    /**
     * Whether TYPO3's Application Context is development (see `GlobalContext::getDebug()`). It turns on
     * the warnings of the library and the checks of html-primitives (its `debug()`), also in a production
     * build.
     */
    debug?: boolean;
    [key: string]: unknown;
}
