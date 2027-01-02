import { afterEach, expect, test, vi } from 'vitest';
import { getComponentInstance, mountAll } from '../../Resources/Private/Client';
import { Field } from '../../Resources/Private/Primitives/Field/Field';
import { Switch } from '../../Resources/Private/Primitives/Switch/Switch';

afterEach(() => {
    document.head.innerHTML = '';
    document.body.innerHTML = '';
    delete (globalThis as Record<symbol, unknown>)[Symbol.for('html-primitives')];
});

// PHP renders the name and the state of the Field into the control and its hydration data already
test.each([
    ['the field', ['field', 'switch']],
    ['the switch', ['switch', 'field']],
])('a control PHP rendered in a Field follows it, when %s mounts first', async (_first, order) => {
    const name = 'people[1][terms]';
    const components = {
        'ui:field': { f1: { props: { id: 'f1', ids: {}, name, disabled: true } } },
        'ui:switch': {
            s1: {
                props: { id: 's1', ids: { hiddenInput: 'field:f1:control' }, name, disabled: true },
                inherited: ['name', 'disabled'],
            },
        },
    };
    document.head.innerHTML = `<script type="application/json" data-html-primitives>${JSON.stringify({ components })}</script>`;
    document.body.innerHTML = `
        <div data-field-root="f1" data-name="${name}">
            <label data-switch-root="s1">
                <input type="hidden" name="${name}" value="" data-empty-value="${name}" data-switch-empty-value-input="s1">
                <input type="checkbox" id="field:f1:control" data-switch-hidden-input="s1" name="${name}">
            </label>
        </div>`;
    const mounts: Record<string, () => void> = {
        field: () => mountAll('ui:field', ({ props }) => new Field(props as never).init()),
        switch: () => mountAll('ui:switch', ({ props }) => new Switch(props as never).init()),
    };
    order.forEach(component => mounts[component]());

    const checkbox = document.querySelector<HTMLInputElement>('[data-switch-hidden-input]')!;
    const emptyValue = document.querySelector<HTMLInputElement>('[data-empty-value]')!;
    expect([checkbox.disabled, emptyValue.disabled]).toEqual([true, true]);

    // a row before it was removed
    const field = getComponentInstance<Field>('ui:field', 'f1')!;
    field.updateProps({ name: 'people[0][terms]', disabled: false });

    await vi.waitFor(() => expect(checkbox.name).toBe('people[0][terms]'));
    expect([checkbox.disabled, emptyValue.disabled]).toEqual([false, false]);
    expect(emptyValue.name).toBe('people[0][terms]');
});
