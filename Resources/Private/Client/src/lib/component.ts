import type { Attrs } from '@zag-js/vanilla';
import { Component as BaseComponent, type BaseProps, type ComponentOptions } from 'html-primitives';
import type { ComponentInterface } from '../types';
import { toKebabCase } from './component-name';

/**
 * Base class of every primitive. A subclass builds its machine in `initMachine()`, connects it in
 * `initApi()` and spreads the props of its parts onto the DOM in `render()`. Call `init()` once to
 * start it.
 *
 * @example
 * ```typescript
 * class Counter extends Component<CounterProps, CounterApi> {
 *     static componentName = 'counter';
 *
 *     initMachine(props: CounterProps) {
 *         return new Machine(counter.machine, props);
 *     }
 *
 *     initApi() {
 *         return counter.connect(this.machine.service, normalizeProps);
 *     }
 *
 *     render() {
 *         const rootEl = this.optionalPart('root');
 *         if (rootEl) this.spreadProps(rootEl, this.api.getRootProps());
 *     }
 * }
 * ```
 */
// The Component of html-primitives: machine, api, render, mounting and destroying are its. Fluid adds
// the document as `doc` and the namespace it was mounted under.
export abstract class Component<Props extends BaseProps = any, Api = any>
    extends BaseComponent<Props, Api>
    implements ComponentInterface<Api>
{
    /** The document the component renders into. */
    readonly document: Document;

    constructor(props: Props, options: ComponentOptions = {}) {
        super(props, options);
        this.document = options.document ?? document;
    }

    /** Alias of `document`. */
    get doc(): Document {
        return this.document;
    }

    /** The Fluid namespace identifier (e.g. "ui") the instance was mounted under. */
    get namespace(): string | undefined {
        const separator = this.entryName.indexOf(':');
        return separator === -1 ? undefined : this.entryName.slice(0, separator);
    }

    /**
     * Kebab form of {@see getName} - what actually appears in DOM-facing identifiers (part attribute
     * names).
     */
    getClientName() {
        return toKebabCase(this.getName());
    }

    /**
     * For every element matching `part`, reads its own `data-value` and hands `{el, value}` to
     * `getProps`; if it returns a props object, spreads it onto that element via `spreadProps`.
     * Returning `null`/`undefined` skips the element (e.g. a value that no longer resolves
     * against a collection). Deliberately does not read any other attribute
     * (disabled/invalid/current/...) or resolve a collection itself - callers read whatever flags
     * they need off `el` and do their own value resolution, since both vary per primitive.
     */
    protected spreadPropsByValue(
        part: string,
        getProps: (ctx: { el: HTMLElement; value: string }) => Attrs | null | undefined,
        options?: { parent?: HTMLElement | Document }
    ): void {
        this.parts<HTMLElement>(part, options?.parent).forEach(el => {
            const value = el.dataset.value;
            if (value === undefined) return;
            const props = getProps({ el, value });
            if (props) this.spreadProps(el, props);
        });
    }

    /** Spreads the props of every part onto its element. Called after every state change. */
    abstract render(): void;
}
