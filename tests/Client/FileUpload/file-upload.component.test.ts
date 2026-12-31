import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { FileUpload } from '../../../Resources/Private/Primitives/FileUpload/FileUpload';

let instance: FileUpload | undefined;
const revoke = vi.fn();

beforeEach(() => {
    let urls = 0;
    vi.stubGlobal(
        'URL',
        Object.assign(class extends URL {}, {
            createObjectURL: () => `blob:${++urls}`,
            revokeObjectURL: revoke,
        })
    );
    document.body.innerHTML = `
        <div data-file-upload-root="f1">
            <input type="file" data-file-upload-hidden-input="f1">
            <ul data-file-upload-item-group="f1" data-value="accepted"></ul>
            <template data-file-upload-item-template="f1">
                <li data-file-upload-item="f1">
                    <div data-file-upload-item-preview="f1" data-match="image/*">
                        <img alt="" data-file-upload-item-preview-image="f1">
                    </div>
                    <div data-file-upload-item-preview="f1" data-match=".*">
                        <span data-file-upload-item-preview-fallback="f1"></span>
                    </div>
                    <span data-file-upload-item-name="f1"></span>
                    <span data-file-upload-badge="f1"></span>
                    <span data-file-upload-item-error="f1" hidden></span>
                    <button data-file-upload-item-delete-trigger="f1"></button>
                </li>
            </template>
        </div>`;
});

afterEach(() => {
    instance?.destroy();
    instance = undefined;
    document.body.innerHTML = '';
    revoke.mockClear();
    vi.unstubAllGlobals();
});

const png = new File(['x'], 'cat.png', { type: 'image/png' });
const pdf = new File(['x'], 'terms.pdf', { type: 'application/pdf' });
// the machine applies an event in a microtask
const settled = () => new Promise(resolve => setTimeout(resolve));

test('renders an item per file, and follows the state of the machine with the same elements', async () => {
    instance = new FileUpload({ id: 'f1', maxFiles: 5 }).init();
    instance.api.setFiles([png, pdf]);
    await settled();

    const items = instance.parts('item');
    expect(instance.parts('itemName').map(el => el.textContent)).toEqual(['cat.png', 'terms.pdf']);
    expect(items.map(item => instance!.parts('itemPreview', item).length)).toEqual([1, 1]);
    expect(instance.part('itemPreviewImage').getAttribute('src')).toBe('blob:1');
    expect(instance.part('itemPreviewFallback').textContent).toBe('PDF');
    expect(instance.parts('itemError').every(el => el.hidden)).toBe(true);

    instance.updateProps({ disabled: true });
    await settled();

    expect(instance.parts('item')).toEqual(items);
    expect(instance.parts<HTMLButtonElement>('itemDeleteTrigger').map(el => el.disabled)).toEqual([
        true,
        true,
    ]);
});

test('releases the preview of a file that is removed', async () => {
    instance = new FileUpload({ id: 'f1', maxFiles: 5 }).init();
    instance.api.setFiles([png]);
    await settled();
    expect(instance.part('itemPreviewImage').getAttribute('src')).toBe('blob:1');

    instance.api.deleteFile(png);
    await settled();

    expect(instance.parts('item')).toHaveLength(0);
    expect(revoke).toHaveBeenCalledExactlyOnceWith('blob:1');
});

test('`parts` reaches the parts of a file and an element of your own in its first render', async () => {
    instance = new FileUpload({
        id: 'f1',
        maxFiles: 5,
        parts: {
            itemName: ({ args, next }) => ({
                ...next(),
                title: args.file.type,
            }),
            itemError: ({ next }) => ({ ...next(), role: 'alert' }),
            badge: ({ args }) => ({ children: args.file.name.split('.').pop() }),
        },
    }).init();
    instance.api.setFiles([pdf]);
    await settled();

    const name = instance.part('itemName');
    expect([name.title, name.textContent]).toEqual(['application/pdf', 'terms.pdf']);
    const error = instance.part('itemError');
    expect([error.getAttribute('role'), error.hidden]).toEqual(['alert', true]);
    expect(instance.part('badge').textContent).toBe('pdf');
});

test('a remount starts without the items of the instance before it', async () => {
    instance = new FileUpload({ id: 'f1', maxFiles: 5 }).init();
    instance.api.setFiles([png]);
    await settled();
    expect(instance.parts('item')).toHaveLength(1);

    instance.destroy();
    instance = new FileUpload({ id: 'f1', maxFiles: 5 }).init();
    expect(instance.parts('item')).toHaveLength(0);

    instance.api.setFiles([pdf]);
    await settled();
    expect(instance.parts('itemName').map(el => el.textContent)).toEqual(['terms.pdf']);
});

test('fills the name of the file into its texts, and picks the text for one file or several', async () => {
    instance = new FileUpload({
        id: 'f1',
        maxFiles: 5,
        translations: {
            deleteFile: 'Remove %fileName% (%fileName%)',
            filesAdded: { one: '%fileNames% added', other: '%count% files added: %fileNames%' },
        },
    }).init();
    // a replacement pattern of String.replace() in a name stays as it is
    instance.api.setFiles([new File(['x'], 'a$&b.pdf'), png]);
    await settled();

    expect(instance.parts('itemDeleteTrigger').map(el => el.getAttribute('aria-label'))).toEqual([
        'Remove a$&b.pdf (a$&b.pdf)',
        'Remove cat.png (cat.png)',
    ]);
    const { filesAdded } = instance.machine.prop('translations');
    expect([filesAdded([png]), filesAdded([png, pdf])]).toEqual([
        'cat.png added',
        '2 files added: cat.png, terms.pdf',
    ]);
});
