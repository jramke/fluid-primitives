import { afterEach, expect, test } from 'vitest';
import { Switch } from '../../../Resources/Private/Primitives/Switch/Switch';

let instance: Switch | undefined;

afterEach(() => {
    instance?.destroy();
    instance = undefined;
    document.body.innerHTML = '';
});

test('shows the indicator of the current state, with what `parts` adds to it', () => {
    document.body.innerHTML = `
        <label data-switch-root="s1">
            <input type="checkbox" data-switch-hidden-input="s1">
            <span data-switch-indicator="s1" data-value="checked">On</span>
            <span data-switch-indicator="s1" data-value="unchecked">Off</span>
        </label>`;

    instance = new Switch({
        id: 's1',
        defaultChecked: true,
        parts: { indicator: ({ args, next }) => ({ ...next(), title: args.value }) },
    }).init();

    const [on, off] = document.querySelectorAll<HTMLElement>('[data-switch-indicator]');
    expect([on.hidden, off.hidden]).toEqual([false, true]);
    expect([on.title, off.title]).toEqual(['checked', 'unchecked']);
    expect(on.getAttribute('aria-hidden')).toBe('true');
    expect(on.textContent).toBe('On');
});
