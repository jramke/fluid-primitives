import * as toc from '@zag-js/toc';
import {
    registerClientPropConverters,
    type ClientPropConverterMap,
    type ConverterMachineProps,
} from '../../Client';

const tocPropConverters = {
    // The scroll container is a CSS selector on the wire and the function Zag expects once converted.
    scrollEl: (selector: string | undefined) =>
        selector ? () => document.querySelector<HTMLElement>(selector) : undefined,
    // PHP can't distinguish a list of objects from any other array for a bare `type="array"` prop,
    // so this only tells TS what the wire value actually is.
    items: (items: toc.TocItem[]) => items,
} satisfies ClientPropConverterMap;

registerClientPropConverters('toc', tocPropConverters);

declare module 'fluid-primitives' {
    interface HydrationPropsOverrides {
        toc: ConverterMachineProps<typeof tocPropConverters>;
    }
}

// The component is that of html-primitives; the props from Fluid's markup are converted before it gets them.
export { Toc } from 'html-primitives/toc';
