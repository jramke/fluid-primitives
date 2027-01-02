/**
 * What has parts, and finds one by any name: every component after `init()`, and the data a
 * `mountAll()` or `mount()` callback gets. On a primitive, TypeScript only accepts the parts of that
 * primitive in `part()`, so a class that extends one finds a part you added through this type.
 *
 * @example
 * ```typescript
 * class SearchCombobox extends Combobox {
 *     render() {
 *         super.render();
 *         const status = (this as PartOwner).optionalPart('statusText');
 *     }
 * }
 * ```
 */
export interface PartOwner {
    /** The `id` of the instance. */
    readonly id: string;
    /** The camelCase name of the component, without a namespace. */
    getName(): string;
    /**
     * The first element of a part of the instance. Throws when there is none: `optionalPart()` is for a
     * part that can be missing.
     *
     * @param name - The camelCase name of the part, e.g. `itemTrigger`.
     * @param parent - Where to search, the whole document by default.
     */
    part<T extends Element = HTMLElement>(name: string, parent?: ParentNode): T;
    /** The first element of a part of the instance, or `null` when there is none, see `part()`. */
    optionalPart<T extends Element = HTMLElement>(name: string, parent?: ParentNode): T | null;
    /** Every element of a part of the instance, see `part()`. */
    parts<T extends Element = HTMLElement>(name: string, parent?: ParentNode): T[];
    /** The CSS selector of a part of the instance, for `closest()` and `matches()`. */
    selector(name: string): string;
}
