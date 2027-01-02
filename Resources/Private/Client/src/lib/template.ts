import { prepareItem } from './nested-components';
import type { PartOwner } from './part-owner';
import { movePortals } from './portal';

/** The options of a {@link Template}. */
export interface TemplateOptions {
    /**
     * Makes the clone represent one real item: sets `data-value` on its root and on every part
     * inside it that exists once per item, and prepares independent root components inside it, such
     * as a `Field` with an `Input`, so `mountAll()` mounts them once the clone is in the page. Leave
     * it out for a template without a per-item value.
     */
    value?: string;
    /**
     * Data attributes to set next to `value`, on the same elements. A boolean toggles a bare
     * `data-x` attribute, `{ disabled: true }` sets `data-disabled` and `false` removes it. A string
     * sets `data-x="value"`. Only has an effect together with `value`. They are for your CSS: what
     * a primitive passes to Zag for an item, such as `disabled`, is in its hydration data.
     */
    attributes?: Record<string, boolean | string>;
}

/**
 * Clones the content of a `<template>` part, which must have exactly one root element, and throws
 * otherwise. It is a `DocumentFragment`, so you can append it directly: `root` stays a valid
 * reference to the element after the fragment has been emptied by the insertion.
 *
 * It works for any "clone a `<template>` and fill it with data that doesn't exist at server render
 * time" case, such as async search results, file upload previews or the rows of a FieldArray.
 */
export class Template extends DocumentFragment {
    /** The one root element of the clone. */
    readonly root: HTMLElement;
    /**
     * @param owner - The component that owns the `<template>`, or the data of its mount callback.
     * @param part - The name of the `<template>` part.
     * @param options - See `TemplateOptions`.
     */
    constructor(
        private readonly owner: PartOwner,
        part: string,
        options: TemplateOptions = {}
    ) {
        super();

        const content = owner
            .part<HTMLTemplateElement>(part)
            .content.cloneNode(true) as DocumentFragment;
        if (content.children.length !== 1) {
            throw new Error(
                `Template: "${part}" must have exactly one root element, found ${content.children.length}.`
            );
        }

        this.append(content);
        this.root = this.firstElementChild as HTMLElement;

        if (options.value !== undefined) {
            prepareItem(owner, this.root, options.value, part, options.attributes);
        }

        movePortals(this);
    }

    /**
     * Finds the first element of `part` inside the clone. Throws when there is none: `optionalPart()` is
     * for a part that can be missing.
     */
    part<T extends Element = HTMLElement>(part: string): T {
        return this.owner.part<T>(part, this);
    }

    /** Finds the first element of `part` inside the clone, or `null` when there is none. */
    optionalPart<T extends Element = HTMLElement>(part: string): T | null {
        return this.owner.optionalPart<T>(part, this);
    }

    /** Finds every element of `part` inside the clone. */
    parts<T extends Element = HTMLElement>(part: string): T[] {
        return this.owner.parts<T>(part, this);
    }
}
