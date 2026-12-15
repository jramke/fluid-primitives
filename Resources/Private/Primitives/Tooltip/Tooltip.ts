import { Tooltip as CroquisTooltip } from '@croquis/ui/tooltip';
import type * as tooltip from '@zag-js/tooltip';
import {
    registerClientPropConverters,
    type ClientPropConverterMap,
    type ConverterMachineProps,
} from '../../Client';

// PHP can't distinguish a list-shaped array from an object-shaped one for a bare `type="array"`
// prop (see WireTypeResolver), so `positioning` resolves to `unknown` on the wire - this converter
// just tells TS what it actually is (a real @zag-js/popper PositioningOptions object) rather than
// transforming the value itself.
const tooltipPropConverters = {
    positioning: (positioning: tooltip.Props['positioning']) => positioning,
} satisfies ClientPropConverterMap;

registerClientPropConverters('tooltip', tooltipPropConverters);

declare module 'fluid-primitives' {
    interface HydrationPropsOverrides {
        tooltip: ConverterMachineProps<typeof tooltipPropConverters>;
    }
}

type TooltipProps = Parameters<CroquisTooltip['transformProps']>[0];

/** A label that shows on hover and focus. */
export class Tooltip extends CroquisTooltip {
    // Fluid's defaults, under what the props set
    transformProps(props: TooltipProps): TooltipProps {
        return {
            interactive: true,
            ...props,
            positioning: { placement: 'top' as const, gutter: 6, ...props.positioning },
        };
    }
}
