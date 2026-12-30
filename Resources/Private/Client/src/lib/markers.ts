import { toKebabCase } from './component-name';

/**
 * The markers of one instance: every part carries `data-<component>-<part>="<id>"`. `part()` and
 * `parts()` find elements by it, anywhere in the document by default, which also finds content that
 * sits away from the root. They take any name, also of parts you added to a primitive. A `mountAll()`
 * callback gets them as `markers`, and `this.markers` of a component has the same members.
 *
 * @example
 * ```ts
 * const sidebar = new Markers('scrollArea', 'sidebar');
 * sidebar.part('viewport')?.scrollTo({ top: 0 });
 * ```
 */
// html-primitives keeps its own Markers internal. `component.markers` is one of those, so this class has
// the same members and no private ones: TypeScript would not take one for the other.
export class Markers {
    /**
     * @param componentName - The camelCase name of the component, e.g. `toggleGroup`.
     * @param id - The `id` of the instance.
     * @param doc - The document to search. The global `document` by default.
     */
    constructor(
        readonly componentName: string,
        readonly id: string,
        readonly doc: Document = document
    ) {}

    /** The attribute that marks `part`, e.g. `data-toggle-group-item`. */
    attr(part: string): string {
        return `data-${toKebabCase(this.componentName).replaceAll('.', '-')}-${toKebabCase(part)}`;
    }

    /** The CSS selector of every element of `part` that belongs to this instance. */
    selector(part: string): string {
        return `[${this.attr(part)}="${CSS.escape(this.id)}"]`;
    }

    /**
     * The first element of `part`.
     *
     * @param name - The camelCase name of the part, e.g. `itemTrigger`.
     * @param parent - Where to search, the whole document by default.
     */
    part<T extends Element = HTMLElement>(name: string, parent: ParentNode = this.doc): T | null {
        return parent.querySelector<T>(this.selector(name));
    }

    /** Every element of `part`, see `part()`. */
    parts<T extends Element = HTMLElement>(name: string, parent: ParentNode = this.doc): T[] {
        return Array.from(parent.querySelectorAll<T>(this.selector(name)));
    }

    /**
     * Marks an element as `part` of this instance, for an element created in the browser.
     *
     * @param element - The element to mark.
     * @param part - The camelCase name of the part.
     * @param value - Sets `data-value`, for a part that exists once per item.
     */
    mark(element: Element, part: string, value?: string): void {
        element.setAttribute(this.attr(part), this.id);
        if (value !== undefined) element.setAttribute('data-value', value);
    }

    /** Whether `el` is a part of this instance, not one of another component it also belongs to. */
    isPart(el: Element): boolean {
        const prefix = this.attr('');
        return el
            .getAttributeNames()
            .some(name => name.startsWith(prefix) && el.getAttribute(name) === this.id);
    }
}
