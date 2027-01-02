import type { PartOwner } from './part-owner';

/**
 * @internal
 *
 * The items of a Select or Combobox are Fluid's markup, or a script's own (`Template`), also where the
 * collection knows no group. So what shows of the list is read from the page: a group without a visible
 * item is hidden, and without any the content and the list are `data-empty` and the message shows.
 */
export function syncItemList(owner: PartOwner): void {
    const isShown = (item: HTMLElement) => !item.hidden;
    for (const group of owner.parts('itemGroup')) {
        group.hidden = !owner.parts('item', group).some(isShown);
    }
    const hasItems = owner.parts('item').some(isShown);
    for (const part of ['content', 'list']) {
        owner.optionalPart(part)?.toggleAttribute('data-empty', !hasItems);
    }
    // the part stays on the page, a live region, and the message in it comes and goes
    owner.optionalPart('empty')?.firstElementChild?.toggleAttribute('hidden', hasItems);
}
