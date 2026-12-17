import type { Component } from 'html-primitives';
import {
    destroyWithin,
    getInstance,
    Markers,
    mountAll as mountEntries,
    mount as mountEntry,
    mountWithin as mountMarkupWithin,
} from 'html-primitives';
import type { HydrationPropsFor, KnownComponentName } from '../types';
import { applyClientPropConverters } from './client-prop-converters';
import { parseNamespacedComponentName } from './component-name';
import { devWarn } from './debug';
import { observePortals, removePortalsWithin } from './portal';

// Mounting is that of html-primitives. Fluid adds the namespace every name has, the client prop
// converters of a component and the portals of a template.

/** What a `mountAll()` or `mount()` callback gets. */
export interface MountData<K extends string> {
    autoMount: boolean;
    props: HydrationPropsFor<K>;
    /** The first element of a part of the instance. */
    part: Markers['part'];
    /** Every element of a part of the instance. */
    parts: Markers['parts'];
    /** The markers of the instance, for `selector()`, `mark()` and a `Template`. */
    markers: Markers;
}

function fluidData<K extends string>(
    baseName: string,
    data: { id: string; props: Record<string, unknown>; autoMount: boolean }
): MountData<K> {
    const markers = new Markers(baseName, data.id);
    return {
        autoMount: data.autoMount,
        props: applyClientPropConverters(baseName, data.props as never) as HydrationPropsFor<K>,
        part: (part, parent) => markers.part(part, parent),
        parts: (part, parent) => markers.parts(part, parent),
        markers,
    };
}

/**
 * Finds a component instance that is already mounted, by the namespaced name it was mounted with and
 * its hydration id (the `id` prop it was rendered with). Works for instances from `mountAll()` and
 * `mount()` alike. It is for primitives that compose two independent instances of themselves at
 * runtime, e.g. the submenus of a Menu.
 *
 * @param componentName - The namespaced name, e.g. `ui:menu`.
 * @param id - The hydration id of the instance.
 * @returns The instance, or `undefined` if none is mounted under that id.
 */
export function getComponentInstance<T extends Component<any, any> = Component<any, any>>(
    componentName: string,
    id: string
): T | undefined {
    parseNamespacedComponentName(componentName);
    return getInstance<T>(componentName, id);
}

/**
 * Mounts every instance of a component that is not mounted yet and was not rendered with
 * `autoMount="{false}"`, and keeps doing so for markup that is added to the page later: a row of a
 * FieldArray, a clone of a `Template`, HTML that Turbo or a `fetch()` swapped in. An instance is
 * destroyed once every element it rendered onto has left the page, and mounts again when its markup
 * comes back. A callback that returns no instance runs once per hydration entry. Calling `mountAll()`
 * again replaces the callback and skips what is mounted.
 *
 * The `props` in the callback are typed from `componentName` via `HydrationPropsFor`. A component
 * without generated types gets an untyped bag.
 *
 * @param componentName - The namespaced name, e.g. `ui:select`.
 * @param callback - Creates the instance of one hydration entry and returns it.
 *
 * @example
 * ```typescript
 * mountAll('ui:accordion', ({ props }) => new Accordion(props).init());
 * ```
 */
export function mountAll<K extends KnownComponentName | (string & {})>(
    componentName: K,
    callback: (data: MountData<Extract<K, string>>) => Component<any, any> | void
) {
    const { baseName } = parseNamespacedComponentName(componentName);
    observePortals();
    mountEntries(componentName, data => callback(fluidData(baseName, data)));
}

/**
 * Mounts the components inside `element` right away, with the callbacks of `mountAll()`, and reads
 * the hydration data blocks that arrived with them. `mountAll()` mounts them anyway, a microtask
 * after the markup arrived, so call it only when you need the instances on your next line, e.g.
 * right after you insert the clone of a `Template`.
 *
 * @param element - An element in the page that holds the new markup.
 */
export function mountWithin(element: Element) {
    if (!element.isConnected) {
        // its parts would not be found in the document, and its instances never rendered
        devWarn('mountWithin(): the element is not in the page. Insert it first.');
        return;
    }
    mountMarkupWithin(element);
}

/**
 * Mounts every instance of a component that is not mounted yet and was not rendered with
 * `autoMount="{false}"`, and keeps doing so for markup that is added to the page later: a row of a
 * FieldArray, a clone of a `Template`, HTML that Turbo or a `fetch()` swapped in. An instance is
 * destroyed once every element it rendered onto has left the page, and mounts again when its markup
 * comes back. A callback that returns no instance runs once per hydration entry. Calling `mountAll()`
 * again replaces the callback and skips what is mounted.
 *
 * The `props` in the callback are typed from `componentName` via `HydrationPropsFor`. A component
 * without generated types gets an untyped bag.
 *
 * @param componentName - The namespaced name, e.g. `ui:select`.
 * @param callback - Creates the instance of one hydration entry and returns it.
 *
 * @example
 * ```typescript
 * mountAll('ui:accordion', ({ props }) => new Accordion(props).init());
 * ```
 */
export function mount<K extends KnownComponentName | (string & {}), T extends Component<any, any>>(
    componentName: K,
    rootId: string,
    callback: (data: MountData<Extract<K, string>>) => T | void
): T | undefined {
    const { baseName } = parseNamespacedComponentName(componentName);
    observePortals();
    return mountEntry<T>(componentName, rootId, data => callback(fluidData(baseName, data))) as
        T | undefined;
}

/**
 * Destroys every mounted instance whose parts are inside `root`, its portaled content included, and
 * forgets it, its hydration data included. `mountAll()` already does this for markup that leaves the
 * page, so call it only when the instances must be gone before your next line runs, e.g. before you
 * rename the fields of the rows after a removed one. Call it before you insert markup that replaces
 * `root` with the same rootIds: their hydration data is forgotten. Instances whose markup already
 * left the page are not found here, `mountAll()` destroys those.
 *
 * @param root - The element that is about to be removed, or was just removed.
 */
export function destroyComponentsWithin(root: Element | Document) {
    if (root instanceof Element) removePortalsWithin(root);
    destroyWithin(root);
}
