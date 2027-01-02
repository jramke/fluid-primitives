import { getFluidPrimitives } from './hydration';
import { removePortalsWithin } from './portal';

let observer: MutationObserver | undefined;

/**
 * @internal
 *
 * Reads the data blocks of the page and of markup that arrives later. Call it before html-primitives
 * mounts: its own observer then runs after this one, so the `debug` global is on for what it mounts.
 *
 * It also removes the portals of markup that left the page, a task later and only when it is still
 * gone: an element Turbo detaches and puts back (`data-turbo-permanent`) keeps them. html-primitives
 * then destroys a component whose content was in such a portal, as with any markup that left.
 */
export function observePage(): void {
    getFluidPrimitives();
    observer ??= new MutationObserver(records => {
        if (records.some(record => record.addedNodes.length > 0)) getFluidPrimitives();

        const gone: Element[] = [];
        for (const record of records) {
            for (const node of record.removedNodes) {
                if (node instanceof Element && node.querySelector('template[data-portal-origin]')) {
                    gone.push(node);
                }
            }
        }
        if (gone.length === 0) return;
        setTimeout(() => gone.filter(el => !el.isConnected).forEach(removePortalsWithin));
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
}
