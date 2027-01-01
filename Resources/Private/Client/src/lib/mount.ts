import type { Component, ComponentClass, MountData as EntryData } from 'html-primitives';
import {
    destroyWithin,
    getInstance,
    mountAll as mountEntries,
    mount as mountEntry,
    mountWithin as mountMarkupWithin,
} from 'html-primitives';
import type { HydrationProps, HydrationPropsOf, MountedPropsOf } from '../types';
import { parseNamespacedComponentName } from './component-name';
import { observePage } from './observe';
import type { PartOwner } from './part-owner';
import { removePortalsWithin } from './portal';

// Mounting is that of html-primitives. Fluid adds the namespace every name has, which is why a class
// alone does not say what to mount, and the portals of a template.

/** What a `mountAll()` or `mount()` callback gets. */
export interface MountData<Props> extends PartOwner {
    /** `false` for a root rendered with `autoMount="{false}"`, which only `mount()` starts. */
    autoMount: boolean;
    /** The client props as the server sent them, plain JSON, with the `id` and the `ids` of the root. */
    props: Props;
    /**
     * Aborts when the instance is destroyed, or for a callback that returns none, once all its parts
     * have left the page. A callback that returns none passes it to every listener it adds, or an
     * element that comes back has it twice. Pass it to what outlives the markup too, such as a
     * listener on `window`.
     */
    signal: AbortSignal;
}

/** A name of `HydrationProps`, which an editor suggests, or any other. */
type ComponentName = keyof HydrationProps | (string & {});

/** The callback of a class: the props are its own, and it has to return an instance, or `undefined` for none. */
type ClassCallback<K extends string, T extends ComponentClass> = (
    data: MountData<MountedPropsOf<K, T>>
) => InstanceType<T> | undefined;

const isComponentClass = (value: unknown): value is ComponentClass =>
    typeof value === 'function' && 'componentName' in value;

/** The callback html-primitives calls, from the arguments after the name (and the id). */
function entryCallback(baseName: string, component: unknown, callback: unknown) {
    const create = (
        isComponentClass(component)
            ? (callback ?? (({ props }: MountData<{ id: string }>) => new component(props).init()))
            : component
    ) as (data: MountData<unknown>) => Component<any, any> | void;
    return (data: EntryData) => create({ ...data, getName: () => baseName });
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
 * comes back. The same goes for a callback that returns no instance: its `signal` aborts, and it runs
 * again, as long as the template has a `ui:part` to follow. Return the component if you create one, or it starts a second time. Calling `mountAll()`
 * again replaces the callback and skips what is mounted.
 *
 * @param componentName - The namespaced name, e.g. `ui:select`.
 * @param component - The class. Without a callback each instance starts with the props of the server.
 * @param callback - Creates the instance of one hydration entry and returns it. A class needs it only for
 * what the server cannot pass, such as a function. Its `props` are typed by the class, and without a
 * class by `HydrationProps`.
 *
 * @example
 * ```typescript
 * mountAll('ui:tabs', Tabs);
 * mountAll('ui:accordion', Accordion, ({ props }) =>
 *     new Accordion({ ...props, onValueChange: ({ value }) => console.log(value) }).init()
 * );
 * mountAll('ui:storeMap', ({ props, part }) => drawMap(part('canvas'), props.zoom));
 * ```
 */
export function mountAll<K extends ComponentName, T extends ComponentClass>(
    componentName: K,
    component: T,
    callback?: ClassCallback<K, T>
): void;
export function mountAll<K extends ComponentName>(
    componentName: K,
    callback: (data: MountData<HydrationPropsOf<K>>) => Component<any, any> | void
): void;
export function mountAll(componentName: string, component: unknown, callback?: unknown): void {
    const { baseName } = parseNamespacedComponentName(componentName);
    observePage();
    mountEntries(componentName, entryCallback(baseName, component, callback));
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
    observePage();
    mountMarkupWithin(element);
}

/**
 * Mounts one instance by its `rootId`, also one rendered with `autoMount="{false}"`. It skips an
 * instance that is already mounted and returns that one without calling `callback`. As with
 * `mountAll()`, the instance is destroyed once every element it rendered onto has left the page. Call
 * `mount()` again when its markup comes back.
 *
 * @param componentName - The namespaced name, e.g. `ui:select`.
 * @param rootId - The `rootId` the instance was rendered with.
 * @param component - The class, as for `mountAll()`.
 * @param callback - As for `mountAll()`.
 * @returns The instance, or `undefined` if the callback returned none or there is no hydration data
 * for it.
 *
 * @example
 * ```typescript
 * const dialog = mount('ui:dialog', 'my-dialog', Dialog);
 * ```
 */
export function mount<K extends ComponentName, T extends ComponentClass>(
    componentName: K,
    rootId: string,
    component: T,
    callback?: ClassCallback<K, T>
): InstanceType<T> | undefined;
export function mount<K extends ComponentName, C extends Component<any, any>>(
    componentName: K,
    rootId: string,
    callback: (data: MountData<HydrationPropsOf<K>>) => C | void
): C | undefined;
export function mount(
    componentName: string,
    rootId: string,
    component: unknown,
    callback?: unknown
): Component<any, any> | undefined {
    const { baseName } = parseNamespacedComponentName(componentName);
    observePage();
    return mountEntry(componentName, rootId, entryCallback(baseName, component, callback));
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
