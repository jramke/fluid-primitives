import { Popover as BasePopover } from 'html-primitives/popover';

type PopoverProps = Parameters<BasePopover['transformProps']>[0];

/** Content in a layer next to its trigger. */
export class Popover extends BasePopover {
    // Fluid's defaults, under what the props set
    transformProps(props: PopoverProps): PopoverProps {
        return {
            ...props,
            positioning: { gutter: 6, ...props.positioning },
        };
    }
}
