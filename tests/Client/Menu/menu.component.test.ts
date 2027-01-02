import { afterEach, expect, test } from 'vitest';
import { Menu } from '../../../Resources/Private/Primitives/Menu/Menu';

let instance: Menu | undefined;

afterEach(() => {
    instance?.destroy();
    instance = undefined;
    document.body.innerHTML = '';
});

function mountFilterableMenu() {
    document.body.innerHTML = `
        <div data-menu-content="m1" role="dialog">
            <input data-menu-input="m1">
            <div data-menu-list="m1">
                <div data-menu-item-group="m1" data-value="edit">
                    <div data-menu-item="m1" data-value="copy">Copy</div>
                    <div data-menu-item="m1" data-value="cut">Cut</div>
                </div>
                <div data-menu-separator="m1"></div>
                <div data-menu-item="m1" data-value="cafe" data-valuetext="Café au lait">Order a coffee</div>
                <div data-menu-empty="m1"><div hidden>No results</div></div>
            </div>
        </div>`;
    instance = new Menu({ id: 'm1', popupType: 'dialog' }).init();

    const query = (selector: string) => document.querySelector<HTMLElement>(selector)!;
    // the part stays on the page as a live region, its content shows and hides
    const emptyMessage = () => query('[data-menu-empty]').firstElementChild as HTMLElement;
    const values = () =>
        [...document.querySelectorAll<HTMLElement>('[data-menu-item]')].map(el => el.dataset.value);
    const type = (text: string) => {
        const input = query('[data-menu-input]') as HTMLInputElement;
        input.value = text;
        input.dispatchEvent(new Event('input', { bubbles: true }));
    };
    return { query, values, type, emptyMessage };
}

test('filters the items while you type and brings them back in order', () => {
    const { query, values, type, emptyMessage } = mountFilterableMenu();
    expect(values()).toEqual(['copy', 'cut', 'cafe']);
    expect(emptyMessage().hidden).toBe(true);

    type('CU');
    expect(values()).toEqual(['cut']);
    expect(query('[data-menu-item-group]').hidden).toBe(false);
    expect(query('[data-menu-separator]').hidden).toBe(true);

    // the valuetext wins over the text of the item, and accents do not matter
    type('cafe au');
    expect(values()).toEqual(['cafe']);
    expect(query('[data-menu-item-group]').hidden).toBe(true);

    type('zzz');
    expect(values()).toEqual([]);
    expect(emptyMessage().hidden).toBe(false);
    expect(query('[data-menu-empty]').hidden).toBe(false);
    expect(query('[data-menu-list]').hasAttribute('data-empty')).toBe(true);

    type('');
    expect(values()).toEqual(['copy', 'cut', 'cafe']);
    expect(emptyMessage().hidden).toBe(true);
    expect(query('[data-menu-separator]').hidden).toBe(false);
    expect(query('[data-menu-list]').hasAttribute('data-empty')).toBe(false);
});

test('marks the input, the list and the empty part for the machine', () => {
    const { query } = mountFilterableMenu();

    const list = query('[data-menu-list]');
    expect(query('[data-menu-input]').getAttribute('aria-controls')).toBe(list.id);
    expect(list.id).not.toBe('');
    expect(list.getAttribute('role')).toBe('menu');
    expect(query('[data-menu-empty]').getAttribute('aria-live')).toBe('polite');
});

test('destroy leaves the menu unfiltered and stops filtering', () => {
    const { query, values, type, emptyMessage } = mountFilterableMenu();
    type('zzz');
    expect(values()).toEqual([]);

    instance!.destroy();
    instance = undefined;
    expect(values()).toEqual(['copy', 'cut', 'cafe']);
    expect(emptyMessage().hidden).toBe(true);
    expect(query('[data-menu-list]').hasAttribute('data-empty')).toBe(false);
    expect(query('[data-menu-separator]').hidden).toBe(false);
    expect((query('[data-menu-input]') as HTMLInputElement).value).toBe('');

    type('zzz');
    expect(values()).toEqual(['copy', 'cut', 'cafe']);
});

test('autoHighlight takes a boolean, the text of one or always', () => {
    document.body.innerHTML = '<div data-menu-content="m1"></div>';
    instance = new Menu({ id: 'm1' }).init();
    const autoHighlight = (value: boolean | string) => {
        instance!.updateProps({ autoHighlight: value as boolean });
        return instance!.machine.prop('autoHighlight');
    };

    expect([true, 'true', '1'].map(autoHighlight)).toEqual([true, true, true]);
    expect([false, 'false', '0', ''].map(autoHighlight)).toEqual([false, false, false, false]);
    expect(autoHighlight('always')).toBe('always');
});

test('ariaLabel names the menu instead of its trigger, as on the server', () => {
    document.body.innerHTML =
        '<button data-menu-trigger="m1">Edit</button><div data-menu-content="m1"></div>';
    instance = new Menu({ id: 'm1', ariaLabel: 'Actions' }).init();

    const content = document.querySelector('[data-menu-content]')!;
    expect(content.getAttribute('aria-label')).toBe('Actions');
    expect(content.hasAttribute('aria-labelledby')).toBe(false);
});

test('a filterable menu without items shows its empty part right away', () => {
    document.body.innerHTML = `
        <div data-menu-content="m1" role="dialog">
            <input data-menu-input="m1">
            <div data-menu-list="m1"></div>
            <div data-menu-empty="m1"><div hidden>No actions</div></div>
        </div>`;
    instance = new Menu({ id: 'm1', popupType: 'dialog' }).init();

    expect(document.querySelector<HTMLElement>('[data-menu-empty] > div')!.hidden).toBe(false);
});
