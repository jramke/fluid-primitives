import { Menu as CroquisMenu, type MenuProps } from '@croquis/ui/menu';
import type * as menu from '@zag-js/menu';
import {
    getGlobal,
    registerClientPropConverters,
    type ClientPropConverterMap,
    type ConverterMachineProps,
} from '../../Client';

// PHP can't distinguish a list-shaped array from an object-shaped one for a bare `type="array"`
// prop (see WireTypeResolver), so `positioning` resolves to `unknown` on the wire - this converter
// just tells TS what it actually is (a real @zag-js/popper PositioningOptions object) rather than
// transforming the value itself.
const menuPropConverters = {
    positioning: (positioning: menu.Props['positioning']) => positioning,
    // `boolean|string` on the wire: a boolean or `always`
    autoHighlight: (autoHighlight: boolean | string | undefined): menu.Props['autoHighlight'] => {
        if (typeof autoHighlight !== 'string') return autoHighlight;
        // Fluid coerces no boolean for a union type, so `autoHighlight="false"` arrives as text
        if (autoHighlight === 'always') return 'always';
        return !['', '0', 'false'].includes(autoHighlight);
    },
} satisfies ClientPropConverterMap;

registerClientPropConverters('menu', menuPropConverters);

declare module 'fluid-primitives' {
    interface HydrationPropsOverrides {
        menu: ConverterMachineProps<typeof menuPropConverters>;
    }
}

/** A menu of actions, options and submenus. */
export class Menu extends CroquisMenu {
    transformProps(props: MenuProps): MenuProps {
        return super.transformProps({ locale: getGlobal('locale'), ...props });
    }

    filterItems(query: string): void {
        super.filterItems(query);
        // the empty part stays on the page, a live region, and the message in it comes and goes
        const hasItems = this.hydrator.query('item') !== null;
        this.hydrator.query('empty')?.firstElementChild?.toggleAttribute('hidden', hasItems);
    }
}
