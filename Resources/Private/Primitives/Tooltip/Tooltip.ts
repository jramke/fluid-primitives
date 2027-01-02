import { Tooltip as BaseTooltip } from 'html-primitives/tooltip';

type TooltipProps = Parameters<BaseTooltip['transformProps']>[0];

/** A label that shows on hover and focus. */
export class Tooltip extends BaseTooltip {
    // Fluid's defaults, under what the props set
    transformProps(props: TooltipProps): TooltipProps {
        return {
            interactive: true,
            ...props,
            positioning: { placement: 'top' as const, gutter: 6, ...props.positioning },
        };
    }
}
