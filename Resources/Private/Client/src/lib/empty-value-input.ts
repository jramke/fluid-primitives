import type { Component } from 'html-primitives';
import { normalizeProps } from './normalize-props';

/**
 * Disables the empty-value input (`<ui:emptyValueInput />`) of a control while the control has a value
 * or is disabled, so the form data holds the value or the empty one, never both. It also keeps its name,
 * `data-empty-value` and form on those of the control, which a renamed field or an `updateProps()`
 * changes. Call it from `render()`.
 *
 * @param component - The control.
 * @param hasValue - Whether the control holds a value right now.
 * @param disabled - Whether the control is disabled, which disables the input as well.
 */
export function syncEmptyValueInput(
    component: Component<any, any>,
    hasValue: boolean,
    disabled?: boolean
): void {
    const el = component.hydrator.query('emptyValueInput');
    if (!el) return;
    const name: string | undefined = component.machine.prop('name');
    component.spreadProps(
        el,
        normalizeProps.input({
            name: name?.replace(/\[\]$/, ''),
            'data-empty-value': name,
            form: component.machine.prop('form'),
            disabled: hasValue || !!disabled,
        })
    );
}
