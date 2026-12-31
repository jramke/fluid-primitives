import type { CollectionItem, ListCollection } from '@zag-js/collection';
import type * as combobox from '@zag-js/combobox';
import { Combobox as BaseCombobox } from 'html-primitives/combobox';
import {
    registerClientPropConverters,
    syncEmptyValueInput,
    type ClientPropConverterMap,
    type ConverterMachineProps,
    type PartOwner,
} from '../../Client';
import { syncItemList } from '../../Client/src/lib/item-list';
import { getListCollectionFromHydrationData } from '../../Client/src/lib/list-collection';
import { resolveTranslations } from './src/combobox.translations';

// Wire shape -> real @zag-js/collection ListCollection instance, registered here (not in
// transformProps) so mountAll/mount convert it before the component is even constructed - see
// client-prop-converters.ts. Runs for every mount regardless of whether `collection` was actually
// present on the wire (e.g. a searchUrl-only, purely async combobox sends none) since a converter
// is registered per prop name, not per wire value - defaulting to an empty collection here rather
// than crashing. The override type below is derived from this const via `typeof` rather than
// hand-typed a second time, so the two can't drift.
const comboboxPropConverters = {
    collection: (
        collection: Parameters<typeof getListCollectionFromHydrationData>[0] | undefined
    ) => getListCollectionFromHydrationData(collection ?? { items: [] }),
    // PHP can't distinguish a list-shaped array from an object-shaped one for a bare `type="array"`
    // prop (see WireTypeResolver), so `positioning` resolves to `unknown` on the wire - this just
    // tells TS what it actually is (a real @zag-js/popper PositioningOptions object).
    positioning: (positioning: combobox.Props['positioning']) => positioning,
    // `resultsCount` is a function in Zag, a text with a placeholder on the wire.
    translations: resolveTranslations,
} satisfies ClientPropConverterMap;

registerClientPropConverters('combobox', comboboxPropConverters);

declare module 'fluid-primitives' {
    interface HydrationPropsOverrides {
        combobox: ConverterMachineProps<typeof comboboxPropConverters>;
    }
}

/** An input that filters a list of items Fluid renders, or a script adds. */
export class Combobox extends BaseCombobox {
    // Fluid renders the items and their groups, and an async search adds its own
    static lists = {};

    private sourceCollection?: ListCollection<any>;

    init(): this {
        super.init();
        this.getSourceCollection();
        return this;
    }

    /**
     * The full, unfiltered collection as it was first passed in, the base your `onInputValueChange`
     * filters from or resets to.
     */
    getSourceCollection<T extends CollectionItem = CollectionItem>(): ListCollection<T> {
        this.sourceCollection ??= this.machine.prop('collection');
        return this.sourceCollection as ListCollection<T>;
    }

    render(): void {
        super.render();
        syncItemList(this);
        const hasValue = (this as PartOwner).parts('hiddenInput').length > 0;
        syncEmptyValueInput(this, hasValue, this.api.disabled);
    }
}
