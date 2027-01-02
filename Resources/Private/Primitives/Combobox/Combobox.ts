import type { CollectionItem, ListCollection } from '@zag-js/collection';
import type * as combobox from '@zag-js/combobox';
import type { ComponentOptions, PartFunctions } from 'html-primitives';
import { Combobox as BaseCombobox } from 'html-primitives/combobox';
import { syncEmptyValueInput, type PartOwner } from '../../Client';
import { syncItemList } from '../../Client/src/lib/item-list';

/** The props of the machine and the one an async search of your own reads. */
export type ComboboxProps = ConstructorParameters<typeof BaseCombobox>[0] & {
    /** The URL your `onInputValueChange` fetches results from. The component doesn't use it. */
    searchUrl?: string;
};

/** An input that filters a list of items Fluid renders, or a script adds. */
export class Combobox extends BaseCombobox {
    // Fluid renders the items and their groups, and an async search adds its own
    static lists = {};

    private sourceCollection?: ListCollection<any>;

    constructor(
        props: ComboboxProps & { parts?: PartFunctions<combobox.Api> },
        options?: ComponentOptions
    ) {
        super(props, options);
    }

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
