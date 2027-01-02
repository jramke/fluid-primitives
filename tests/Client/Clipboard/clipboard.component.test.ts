import { afterEach, expect, test } from 'vitest';
import { Clipboard } from '../../../Resources/Private/Primitives/Clipboard/Clipboard';

let clipboard: Clipboard | undefined;

afterEach(() => {
    clipboard?.destroy();
    clipboard = undefined;
    document.body.innerHTML = '';
});

// jsdom has no Clipboard API, which Zag needs to copy
Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: () => Promise.resolve() },
    configurable: true,
});

function mountClipboard(translations: ConstructorParameters<typeof Clipboard>[0]['translations']) {
    document.body.innerHTML = `
        <div data-clipboard-root="c1">
            <button data-clipboard-trigger="c1">Copy</button>
        </div>`;
    clipboard = new Clipboard({
        id: 'c1',
        value: 'x',
        translations,
    });
    clipboard.init();
    return document.querySelector('button')!;
}

test.each([
    ['the texts of both states', { triggerLabel: { idle: 'Copy it', copied: 'Copied it' } }],
    [
        'a triggerLabel function',
        { triggerLabel: (copied: boolean) => (copied ? 'Copied it' : 'Copy it') },
    ],
])('labels the trigger per state from %s', async (_case, translations) => {
    const triggerEl = mountClipboard(translations);
    expect(triggerEl.getAttribute('aria-label')).toBe('Copy it');

    clipboard!.machine.send({ type: 'COPY' });
    await new Promise(resolve => setTimeout(resolve, 0));

    expect(triggerEl.getAttribute('aria-label')).toBe('Copied it');
});
