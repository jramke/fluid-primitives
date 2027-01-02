import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { Slider } from '../../../Resources/Private/Primitives/Slider/Slider';

let instance: Slider | undefined;

beforeEach(() => {
    vi.stubGlobal(
        'ResizeObserver',
        class {
            observe() {}
            unobserve() {}
            disconnect() {}
        }
    );
});

afterEach(() => {
    instance?.destroy();
    instance = undefined;
    document.body.innerHTML = '';
    vi.unstubAllGlobals();
});

function renderRange(name: string) {
    document.body.innerHTML = `
        <form><div data-slider-root="s1"><div data-slider-control="s1">
            <div data-slider-thumb="s1" data-value="0"><input type="text" hidden name="${name}" value="20" data-slider-hidden-input="s1"></div>
            <div data-slider-thumb="s1" data-value="1"><input type="text" hidden name="${name}" value="80" data-slider-hidden-input="s1"></div>
        </div></div></form>`;
    return () => [...new FormData(document.querySelector('form')!).entries()];
}

test('submits a range under the name as given, Zag adds no brackets of its own', () => {
    const entries = renderRange('range[]');

    instance = new Slider({ id: 's1', name: 'range[]', defaultValue: [20, 80] });
    instance.init();

    expect(entries()).toEqual([
        ['range[]', '20'],
        ['range[]', '80'],
    ]);
});

test('names every thumb of a range by its label, without pointing at the shared label part', () => {
    document.body.innerHTML = `
        <div data-slider-root="s1">
            <label data-slider-label="s1">Price</label>
            <div data-slider-control="s1">
                <div data-slider-thumb="s1" data-value="0"></div>
                <div data-slider-thumb="s1" data-value="1"></div>
            </div>
        </div>`;

    instance = new Slider({
        id: 's1',
        defaultValue: [20, 80],
        thumbLabels: ['Minimum price', 'Maximum price'],
    });
    instance.init();

    const thumbs = [...document.querySelectorAll<HTMLElement>('[data-slider-thumb]')];
    expect(thumbs.map(thumb => thumb.getAttribute('aria-label'))).toEqual([
        'Minimum price',
        'Maximum price',
    ]);
    expect(thumbs.map(thumb => thumb.hasAttribute('aria-labelledby'))).toEqual([false, false]);
});

test('keeps a disabled thumb disabled and out of the form, while the other one stays usable', () => {
    const entries = renderRange('range[]');
    document
        .querySelector('[data-slider-thumb][data-value="0"]')!
        .setAttribute('data-thumb-disabled', '');

    instance = new Slider({ id: 's1', name: 'range[]', defaultValue: [20, 80] });
    instance.init();

    const [first, second] = document.querySelectorAll<HTMLElement>('[data-slider-thumb]');
    expect(first.hasAttribute('data-disabled')).toBe(true);
    expect(second.hasAttribute('data-disabled')).toBe(false);
    expect(entries()).toEqual([['range[]', '80']]);
});

test('takes `parts` next to the props only Fluid has, and keeps the text of the part', () => {
    document.body.innerHTML = `
        <div data-slider-root="s1"><output data-slider-value-text="s1"></output></div>`;

    instance = new Slider({
        id: 's1',
        defaultValue: [20, 80],
        thumbLabels: ['From', 'To'],
        parts: { valueText: ({ api, next }) => ({ ...next(), title: String(api.value.length) }) },
    });
    instance.init();

    const output = document.querySelector('output')!;
    expect(output.title).toBe('2');
    expect(output.textContent).toBe('20 - 80');
});
