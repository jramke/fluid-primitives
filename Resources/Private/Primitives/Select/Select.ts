import type { CollectionItem, ListCollection } from '@zag-js/collection';
import type * as select from '@zag-js/select';
import type { ComponentOptions, PartFunctions } from 'html-primitives';
import { Select as BaseSelect } from 'html-primitives/select';
import {
    registerClientPropConverters,
    syncEmptyValueInput,
    type ClientPropConverterMap,
    type ConverterMachineProps,
} from '../../Client';
import { syncItemList } from '../../Client/src/lib/item-list';
import { getListCollectionFromHydrationData } from '../../Client/src/lib/list-collection';
import { resolveTranslations } from './src/select.translations';

// Wire shape -> real @zag-js/collection ListCollection instance. Registered here (not in
// transformProps) so mountAll/mount convert it before the component is even constructed - see
// client-prop-converters.ts. The override type below is derived from this const via `typeof`
// rather than hand-typed a second time, so the two can't drift.
const selectPropConverters = {
    collection: (collection: Parameters<typeof getListCollectionFromHydrationData>[0]) =>
        getListCollectionFromHydrationData(collection),
    // PHP can't distinguish a list-shaped array from an object-shaped one for a bare `type="array"`
    // prop (see WireTypeResolver), so `positioning` resolves to `unknown` on the wire - this just
    // tells TS what it actually is (a real @zag-js/popper PositioningOptions object).
    positioning: (positioning: select.Props['positioning']) => positioning,
    // `itemAnnouncement` is a function in Zag, a text with placeholders on the wire.
    translations: resolveTranslations,
} satisfies ClientPropConverterMap;

registerClientPropConverters('select', selectPropConverters);

declare module 'fluid-primitives' {
    interface HydrationPropsOverrides {
        select: ConverterMachineProps<typeof selectPropConverters>;
    }
}

/** The props of the machine and the callbacks of the component around it. */
export interface SelectProps extends select.Props {
    /**
     * Called with the text of the filter `input` whenever it changes, and with `''` when the select closes.
     * Filter the collection from {@link Select.getSourceCollection} and pass it to `updateProps`.
     */
    onInputValueChange?: (details: { inputValue: string }) => void;
}

type SelectInput = ConstructorParameters<typeof BaseSelect>[0];

/** A select with a filter input, whose items Fluid renders. */
export class Select extends BaseSelect {
    // Fluid renders the items and their groups
    static lists = {};

    private sourceCollection?: ListCollection<any>;

    constructor(
        props: SelectProps & { parts?: PartFunctions<select.Api> },
        options?: ComponentOptions
    ) {
        super(props, options);
    }

    /**
     * The full, unfiltered collection as it was first passed in. A filter starts from it, and an item
     * the current collection no longer holds is found in it to hide it.
     *
     * @returns The collection the select was created with.
     */
    getSourceCollection<T extends CollectionItem = CollectionItem>(): ListCollection<T> {
        this.sourceCollection ??= this.machine.prop('collection');
        return this.sourceCollection as ListCollection<T>;
    }

    transformProps(props: SelectInput): SelectInput {
        return {
            ...super.transformProps(props),
            onOpenChange: details => {
                if (!details.open) this.resetFilter();
                props.onOpenChange?.(details);
            },
        };
    }

    init(): this {
        super.init();
        this.getSourceCollection();
        this.part('input')?.addEventListener('input', this.handleInput);
        return this;
    }

    destroy(): void {
        this.part('input')?.removeEventListener('input', this.handleInput);
        super.destroy();
    }

    private handleInput = (event: Event) => {
        this.notifyInput((event.target as HTMLInputElement).value);
    };

    private resetFilter() {
        const inputEl = this.part<HTMLInputElement>('input');
        if (!inputEl || inputEl.value === '') return;
        inputEl.value = '';
        this.notifyInput('');
    }

    private notifyInput(inputValue: string) {
        (this.userProps as SelectProps).onInputValueChange?.({ inputValue });
    }

    render(): void {
        super.render();
        syncItemList(this.markers);
        // Zag leaves an empty select without a selected option, which a form leaves out: the empty-value
        // input submits the name then.
        syncEmptyValueInput(this, this.api.value.length > 0, this.api.disabled);
    }
}
