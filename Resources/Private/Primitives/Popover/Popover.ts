import { Popover as CroquisPopover } from '@croquis/ui/popover';
import type * as popover from '@zag-js/popover';
import {
    registerClientPropConverters,
    type ClientPropConverterMap,
    type ConverterMachineProps,
} from '../../Client';

// PHP can't distinguish a list-shaped array from an object-shaped one for a bare `type="array"`
// prop (see WireTypeResolver), so `positioning` resolves to `unknown` on the wire - this converter
// just tells TS what it actually is (a real @zag-js/popper PositioningOptions object) rather than
// transforming the value itself.
const popoverPropConverters = {
    positioning: (positioning: popover.Props['positioning']) => positioning,
} satisfies ClientPropConverterMap;

registerClientPropConverters('popover', popoverPropConverters);

declare module 'fluid-primitives' {
    interface HydrationPropsOverrides {
        popover: ConverterMachineProps<typeof popoverPropConverters>;
    }
}

type PopoverProps = Parameters<CroquisPopover['transformProps']>[0];

/** Content in a layer next to its trigger. */
export class Popover extends CroquisPopover {
    // Fluid's defaults, under what the props set
    transformProps(props: PopoverProps): PopoverProps {
        return {
            ...props,
            positioning: { gutter: 6, ...props.positioning },
        };
    }
}
