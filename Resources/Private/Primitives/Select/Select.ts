import type { CollectionItem, ListCollection } from '@zag-js/collection';
import type * as select from '@zag-js/select';
import type { ComponentOptions, PartFunctions } from 'html-primitives';
import { Select as BaseSelect, type SelectProps as BaseSelectProps } from 'html-primitives/select';
import { syncEmptyValueInput } from '../../Client';
import { syncItemList } from '../../Client/src/lib/item-list';

/** The props of the machine and the callbacks of the component around it. */
export interface SelectProps extends BaseSelectProps {
    /**
     * Called with the text of the filter `input` whenever it changes, and with `''` when the select closes.
     * Filter the collection from {@link Select.getSourceCollection} and pass it to `updateProps`.
     */
    onInputValueChange?: (details: { inputValue: string }) => void;
}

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

    transformProps(props: BaseSelectProps): BaseSelectProps {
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
        this.optionalPart('input')?.addEventListener('input', this.handleInput);
        return this;
    }

    destroy(): void {
        this.optionalPart('input')?.removeEventListener('input', this.handleInput);
        super.destroy();
    }

    private handleInput = (event: Event) => {
        this.notifyInput((event.target as HTMLInputElement).value);
    };

    private resetFilter() {
        const inputEl = this.optionalPart<HTMLInputElement>('input');
        if (!inputEl || inputEl.value === '') return;
        inputEl.value = '';
        this.notifyInput('');
    }

    private notifyInput(inputValue: string) {
        (this.userProps as SelectProps).onInputValueChange?.({ inputValue });
    }

    render(): void {
        super.render();
        syncItemList(this);
        // Zag leaves an empty select without a selected option, which a form leaves out: the empty-value
        // input submits the name then.
        syncEmptyValueInput(this, this.api.value.length > 0, this.api.disabled);
    }
}
