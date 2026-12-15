import type * as numberInput from '@zag-js/number-input';
import {
    registerClientPropConverters,
    type ClientPropConverterMap,
    type ConverterMachineProps,
} from '../../Client';

// PHP can't distinguish a list-shaped array from an object-shaped one for a bare `type="array"`
// prop (see WireTypeResolver), so `formatOptions` resolves to `unknown` on the wire - this converter
// just tells TS what it actually is (a real Intl.NumberFormatOptions object) rather than
// transforming the value itself.
const numberInputPropConverters = {
    formatOptions: (formatOptions: numberInput.Props['formatOptions']) => formatOptions,
} satisfies ClientPropConverterMap;

registerClientPropConverters('numberInput', numberInputPropConverters);

declare module 'fluid-primitives' {
    interface HydrationPropsOverrides {
        numberInput: ConverterMachineProps<typeof numberInputPropConverters>;
    }
}

// The component is that of html-primitives; the props from Fluid's markup are converted before it gets them.
export { NumberInput } from 'html-primitives/number-input';
