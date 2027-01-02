import type * as menu from '@zag-js/menu';
import type { ComponentOptions, PartFunctions } from 'html-primitives';
import { Menu as BaseMenu, type MenuProps as BaseMenuProps } from 'html-primitives/menu';
import { getGlobal } from '../../Client';

/** The props of the machine, with an `autoHighlight` a template can write. */
export interface MenuProps extends Omit<BaseMenuProps, 'autoHighlight'> {
    /** Highlights the first item while the query of the filter `input` changes, or `always`. */
    autoHighlight?: boolean | string;
    /** The accessible name of the menu, instead of its trigger. */
    ariaLabel?: string;
}

// Fluid coerces no boolean for a union type, so `autoHighlight="false"` arrives as text
const toAutoHighlight = (value: MenuProps['autoHighlight']): BaseMenuProps['autoHighlight'] =>
    typeof value !== 'string' || value === 'always'
        ? (value as BaseMenuProps['autoHighlight'])
        : !['', '0', 'false'].includes(value);

/** A menu of actions, options and submenus. */
export class Menu extends BaseMenu {
    constructor(
        props: MenuProps & { parts?: PartFunctions<menu.Api> },
        options?: ComponentOptions
    ) {
        super(props as BaseMenuProps, options);
    }

    transformProps({ autoHighlight, ariaLabel, ...props }: MenuProps): BaseMenuProps {
        return super.transformProps({
            locale: getGlobal('locale'),
            ...props,
            'aria-label': ariaLabel ?? props['aria-label'],
            autoHighlight: toAutoHighlight(autoHighlight),
        });
    }

    filterItems(query: string): void {
        super.filterItems(query);
        // the empty part stays on the page, a live region, and the message in it comes and goes
        const hasItems = this.optionalPart('item') !== null;
        this.optionalPart('empty')?.firstElementChild?.toggleAttribute('hidden', hasItems);
    }
}
