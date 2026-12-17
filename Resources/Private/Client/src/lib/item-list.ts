import type { Markers } from 'html-primitives';

/**
 * @internal
 *
 * The items of a Select or Combobox are Fluid's markup, or a script's own (`Template`), also where the
 * collection knows no group. So what shows of the list is read from the page: a group without a visible
 * item is hidden, and without any the content and the list are `data-empty` and the message shows.
 */
export function syncItemList(markers: Markers): void {
    const isShown = (item: HTMLElement) => !item.hidden;
    for (const group of markers.parts('itemGroup')) {
        group.hidden = !markers.parts('item', group).some(isShown);
    }
    const hasItems = markers.parts('item').some(isShown);
    for (const part of ['content', 'list']) {
        markers.part(part)?.toggleAttribute('data-empty', !hasItems);
    }
    // the part stays on the page, a live region, and the message in it comes and goes
    markers.part('empty')?.firstElementChild?.toggleAttribute('hidden', hasItems);
}
