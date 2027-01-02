import type { FileRejection, ItemType } from '@zag-js/file-upload';
import * as fileUpload from '@zag-js/file-upload';
import { isValidFileType } from '@zag-js/file-utils';
import { translation, type BaseProps, type PartDefaults, type WithTexts } from 'html-primitives';
import {
    mergeProps,
    registerClientPropConverters,
    Template,
    ZagComponent,
    type ClientPropConverterMap,
    type ConverterMachineProps,
} from '../../Client';

// `accept` is declared type="mixed" (it's a MIME type, a list of them, or an per-extension accept
// map, and PHP has no closed type for that union) so it resolves to `unknown` on the wire - this
// converter just tells TS what it actually is (Zag's own accept shape) rather than transforming the
// value itself.
const fileUploadPropConverters = {
    accept: (accept: fileUpload.Props['accept']) => accept,
} satisfies ClientPropConverterMap;

registerClientPropConverters('fileUpload', fileUploadPropConverters);

declare module 'fluid-primitives' {
    interface HydrationPropsOverrides {
        fileUpload: ConverterMachineProps<typeof fileUploadPropConverters>;
    }
}

const fileText = translation((file: File) => ({ fileName: file.name }));

const translations = {
    itemPreview: fileText,
    deleteFile: fileText,
    fileDeleted: fileText,
    filesAdded: translation(
        (files: File[]) => ({
            count: files.length,
            fileNames: files.map(file => file.name).join(', '),
        }),
        files => files.length
    ),
};

interface ItemEntry {
    file: File;
    type: ItemType;
    errors: string[];
    /** The object URL of an image, once there is a preview for it. */
    url?: string;
}

/**
 * `existingFilesCount` is a plain integer (not a list of `File` objects) precisely so the already-
 * persisted files it represents never enter the machine's own `acceptedFiles` - anything that does
 * also ends up in the hidden input's `FileList` (via the machine's own `syncInputElement` action)
 * and gets resubmitted on the next form post, which would silently overwrite an already-stored file
 * with placeholder content reconstructed from just its name/size. Subtracting the count from
 * `maxFiles` instead gets the same "remaining slots" UX (and the machine's own `TOO_MANY_FILES`
 * rejection) without ever touching a real `File`.
 */
type FileUploadPrimitiveProps = WithTexts<Partial<fileUpload.Props>, typeof translations> &
    BaseProps & {
        existingFilesCount?: number;
    };

function resolveMaxFiles(props: FileUploadPrimitiveProps): number | undefined {
    const existingFilesCount = props.existingFilesCount ?? 0;
    if (existingFilesCount <= 0 || typeof props.maxFiles !== 'number') return props.maxFiles;

    return Math.max(0, props.maxFiles - existingFilesCount);
}

/**
 * The stable, per-file identity stamped onto every rendered item's `data-value` (and folded into
 * its `id`) - matches zag-js's own `getFileId` intent (`@zag-js/file-upload`), which does the same
 * thing internally but isn't part of that package's public API (only its main entry and `./anatomy`
 * are exported; the `.dom` module `getFileId` lives in isn't), and returns a hash rather than this
 * plain, readable string. Exported so userland code can go from a rendered item's `data-value` back
 * to the real `File` it represents (e.g. `acceptedFiles.find(f => fileValue(f) === value)`) without
 * reimplementing this exact format - see the FileUpload "Custom Item Layout" docs example.
 */
export function fileValue(file: File): string {
    return `${file.name}-${file.size}`;
}

/**
 * Whether `file` should use the `itemPreview` variant tagged with `pattern` (e.g. `image/*` or
 * `.pdf`). `.*`/`*`/empty are our own catch-all sentinel for a fallback variant - zag-js's own
 * `isValidFileType` (`@zag-js/file-utils`) has no such "match everything" concept (a leading-dot
 * pattern there means a literal file extension), so that case is handled before delegating.
 * Otherwise reuses `isValidFileType`'s own accept-string matching (wildcard MIME types, exact MIME
 * types, and file extensions) instead of re-implementing it.
 */
function matchesFileType(pattern: string | undefined, file: File): boolean {
    if (!pattern || pattern === '.*' || pattern === '*') return true;
    return isValidFileType(file, pattern)[0];
}

function fileExtension(fileName: string): string {
    const dotIndex = fileName.lastIndexOf('.');
    return dotIndex === -1 ? '' : fileName.slice(dotIndex + 1).toUpperCase();
}

// the parts of a file, rendered from its `File` by renderItem(), not from the markup
const FILE_PARTS = new Set([
    'item',
    'itemName',
    'itemSizeText',
    'itemPreview',
    'itemPreviewImage',
    'itemDeleteTrigger',
    'itemError',
    'itemPreviewFallback',
]);

/**
 * A file input with a dropzone. Its items come from a `ui:template`, next to the ones Fluid renders for
 * the files that are stored already.
 */
export class FileUpload extends ZagComponent<FileUploadPrimitiveProps, fileUpload.Api> {
    static componentName = 'fileUpload';
    static zag = fileUpload;
    static translations = translations;
    static control = 'hiddenInput';

    private fileItems = new Map<HTMLElement, ItemEntry>();
    private previewCleanups = new Map<HTMLElement, () => void>();
    private lastAcceptedFiles: File[] | null = null;
    private lastRejectedFiles: FileRejection[] | null = null;

    transformProps(props: FileUploadPrimitiveProps): FileUploadPrimitiveProps {
        return { ...super.transformProps(props), maxFiles: resolveMaxFiles(props) };
    }

    getPartArgs(part: string, el: HTMLElement): Record<string, unknown> | null {
        if (FILE_PARTS.has(part)) return null;
        const args = super.getPartArgs(part, el);
        if (part === 'itemGroup') return { type: args?.value || 'accepted' };
        // an element of your own inside an item, which only `parts` renders
        const entry = this.fileItems.get(el.closest<HTMLElement>(this.selector('item'))!);
        return entry ? { ...args, file: entry.file, type: entry.type } : args;
    }

    getPartProps(part: string, args: Record<string, unknown>, el?: HTMLElement) {
        const props = super.getPartProps(part, args, el);
        if (!props || (part !== 'dropzone' && part !== 'trigger')) return props;
        // These take the focus, the hidden input is aria-hidden: the field's helper and error texts
        // have to be described from them to be announced at all.
        return mergeProps(props, { 'aria-describedby': this.field?.attrs?.['aria-describedby'] });
    }

    render(): void {
        // first, so the loop over the parts reaches your own elements in a new item too
        this.renderItemGroups();
        super.render();
    }

    private renderItemGroups() {
        const acceptedFiles = this.api.acceptedFiles;
        const rejectedFiles = this.api.rejectedFiles;

        const filesChanged =
            acceptedFiles !== this.lastAcceptedFiles || rejectedFiles !== this.lastRejectedFiles;

        const itemGroupEls = this.parts<HTMLElement>('itemGroup');
        itemGroupEls.forEach(itemGroupEl => {
            const type = (itemGroupEl.dataset.value as ItemType) || 'accepted';
            // Existing (already-persisted) items are authored directly in Fluid rather than
            // populated from the machine's File-based acceptedFiles/rejectedFiles - wire their
            // delete behavior once, independent of the files-changed check below.
            this.wireExistingItemDeleteTriggers(itemGroupEl);

            if (filesChanged) {
                const entries: ItemEntry[] =
                    type === 'rejected'
                        ? rejectedFiles.map(({ file, errors }) => ({ file, type, errors }))
                        : acceptedFiles.map(file => ({ file, type, errors: [] }));

                this.replaceItems(itemGroupEl, entries, type);
            }
        });
        this.fileItems.forEach((entry, itemEl) => this.renderItem(itemEl, entry));
        itemGroupEls.forEach(itemGroupEl => this.updateEmptyState(itemGroupEl));

        this.lastAcceptedFiles = acceptedFiles;
        this.lastRejectedFiles = rejectedFiles;
    }

    /**
     * An `itemGroup` is "empty" only once none of its items - machine-managed or existing - are
     * visible, so an edit form pre-populated with existing files never shows the empty state
     * underneath them.
     */
    private updateEmptyState(itemGroupEl: HTMLElement) {
        const emptyStateEl = this.optionalPart('emptyState', itemGroupEl);
        if (!emptyStateEl) return;

        const hasVisibleItems = this.parts('item', itemGroupEl).some(el => !el.hidden);

        emptyStateEl.hidden = hasVisibleItems;
    }

    /**
     * Existing items carry their own `ui:fileUploadDeleteCheckbox` (unchecked, hidden) as a
     * sibling of their `itemDeleteTrigger` button - not nested inside it, since a native `<button>`
     * may not contain interactive descendants like `<input>`. Clicking the trigger checks that box
     * (so the deletion is applied on the next form submission) and hides the item, mirroring how a
     * machine-managed item disappears on delete. Wiring is idempotent so it's safe to call on every
     * render.
     */
    private wireExistingItemDeleteTriggers(itemGroupEl: HTMLElement) {
        const existingItemEls = this.parts('item', itemGroupEl).filter(
            el => el.dataset.type === 'existing' && !el.dataset.fileUploadWired
        );

        existingItemEls.forEach(itemEl => {
            itemEl.dataset.fileUploadWired = 'true';

            const checkboxEl = itemEl.querySelector<HTMLInputElement>('input[type="checkbox"]');
            const deleteTriggerEl = this.optionalPart('itemDeleteTrigger', itemEl);
            if (!checkboxEl || !deleteTriggerEl) return;

            deleteTriggerEl.addEventListener('click', () => {
                if (this.api.disabled || this.api.readOnly) return;
                checkboxEl.checked = true;
                itemEl.hidden = true;
                this.updateEmptyState(itemGroupEl);
            });
        });
    }

    /**
     * `rejectedItemTemplate` is an optional second `ui:template`, letting a consumer author
     * completely different markup for rejected items (e.g. no preview, shown in its own list below
     * the accepted files) instead of reusing `itemTemplate` for both - see the "Custom Item Layout"
     * docs example. Falls back to `itemTemplate` when it isn't present, so existing single-template
     * consumers are unaffected.
     */
    private resolveItemTemplatePart(type: ItemType): string {
        if (type === 'rejected' && this.optionalPart('rejectedItemTemplate')) {
            return 'rejectedItemTemplate';
        }
        return 'itemTemplate';
    }

    private replaceItems(itemGroupEl: HTMLElement, entries: ItemEntry[], type: ItemType) {
        // by the markup, not by `fileItems`: an instance that was destroyed leaves its items behind
        this.parts('item', itemGroupEl)
            .filter(el => el.dataset.type !== 'existing')
            .forEach(itemEl => {
                this.previewCleanups.get(itemEl)?.();
                this.previewCleanups.delete(itemEl);
                this.fileItems.delete(itemEl);
                itemEl.remove();
            });

        const templatePart = this.resolveItemTemplatePart(type);

        entries.forEach(entry => {
            const instance = new Template(this, templatePart, {
                value: fileValue(entry.file),
            });
            this.fileItems.set(instance.root, entry);
            this.createPreview(instance.root, entry);
            itemGroupEl.appendChild(instance);
        });
    }

    private renderItem(itemEl: HTMLElement, { file, type, errors, url }: ItemEntry) {
        const args = { file, type };
        const render = (part: string, partArgs: Record<string, unknown>, defaults?: PartDefaults) =>
            this.parts(part, itemEl).forEach(el => this.renderPart(part, partArgs, el, defaults));

        this.renderPart('item', args, itemEl);
        render(
            'itemError',
            { ...args, errors },
            { props: { hidden: errors.length === 0 }, text: errors.join(', ') }
        );
        render('itemName', args, { text: file.name });
        render('itemSizeText', args, { text: this.api.getFileSize(file) });
        render('itemPreview', args);
        render('itemPreviewFallback', args, { text: fileExtension(file.name) });
        if (url) render('itemPreviewImage', { ...args, url });
        render('itemDeleteTrigger', args);
    }

    /** Keeps the one `itemPreview` that matches the file, and gives an image its object URL. */
    private createPreview(itemEl: HTMLElement, entry: ItemEntry) {
        const previews = this.parts('itemPreview', itemEl);
        const matched =
            previews.find(el => matchesFileType(el.dataset.match, entry.file)) ?? previews.at(-1);
        if (!matched) return;

        // Prune rather than hide: the unmatched variants are mutually-exclusive alternatives and the
        // match is permanent for a given file, so they'd only be dead markup.
        previews.forEach(el => el !== matched && el.remove());

        if (
            !this.optionalPart('itemPreviewImage', matched) ||
            !entry.file.type.startsWith('image/')
        )
            return;
        const cleanup = this.api.createFileUrl(entry.file, url => (entry.url = url));
        this.previewCleanups.set(itemEl, cleanup);
    }

    destroy() {
        this.previewCleanups.forEach(cleanup => cleanup());
        this.previewCleanups.clear();
        this.fileItems.clear();
        super.destroy();
    }
}
