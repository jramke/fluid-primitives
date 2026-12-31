import type * as slider from '@zag-js/slider';
import type { ComponentOptions, PartFunctions } from 'html-primitives';
import { Slider as BaseSlider } from 'html-primitives/slider';
import {
    registerClientPropConverters,
    type ClientPropConverterMap,
    type ConverterMachineProps,
} from '../../Client';

// PHP can't distinguish a list-shaped array from an object-shaped one for a bare `type="array"`
// prop (see WireTypeResolver), so `thumbSize` resolves to `unknown` on the wire - this converter
// just tells TS what it actually is (a real @zag-js/slider `{ width, height }` size) rather than
// transforming the value itself.
const sliderPropConverters = {
    thumbSize: (thumbSize: slider.Props['thumbSize']) => thumbSize,
} satisfies ClientPropConverterMap;

registerClientPropConverters('slider', sliderPropConverters);

declare module 'fluid-primitives' {
    interface HydrationPropsOverrides {
        slider: ConverterMachineProps<typeof sliderPropConverters>;
    }
}

/** The props of the machine and the ones the component turns into machine props. */
export interface SliderProps extends slider.Props {
    /** The accessible name of each thumb, by its index. Zag takes a function, a template a list. */
    thumbLabels?: string[];
}

type SliderInput = Partial<SliderProps> & { id?: string };

/** One or several values on a track. */
export class Slider extends BaseSlider {
    static texts = {
        ...BaseSlider.texts,
        valueText: (api: slider.Api) => api.value.join(' - '),
    };

    constructor(
        props: SliderInput & { parts?: PartFunctions<slider.Api> },
        options?: ComponentOptions
    ) {
        super(props, options);
    }

    transformProps({ thumbLabels, ...props }: SliderInput): SliderInput {
        return thumbLabels
            ? { getAriaLabel: ({ index }) => thumbLabels[index] ?? '', ...props }
            : props;
    }

    // a thumb can have a name and be disabled on its own, its hidden input goes with it
    getPartArgs(part: string, el: HTMLElement): Record<string, unknown> | null {
        const args = super.getPartArgs(part, el);
        if (!args || (part !== 'thumb' && part !== 'hiddenInput')) return args;
        const thumb = el.closest<HTMLElement>(this.markers.selector('thumb'));
        // the hidden input gets the name as it is: Zag would add a `[]` of its own to a range's
        const name =
            thumb?.dataset.name ?? (part === 'hiddenInput' ? this.machine.prop('name') : undefined);
        return {
            index: Number(args.index ?? args.value ?? 0),
            name,
            disabled: thumb?.hasAttribute('data-thumb-disabled') || undefined,
        };
    }
}
