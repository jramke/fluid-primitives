import type { ComponentOptions, PartFunctions } from 'html-primitives';
import { Toc as BaseToc } from 'html-primitives/toc';

type BaseTocProps = ConstructorParameters<typeof BaseToc>[0];

/** The props of the machine, with a `scrollEl` a template can write. */
export interface TocProps extends Omit<BaseTocProps, 'scrollEl' | 'parts'> {
    /** The scroll container the headings sit in: its CSS selector, or a function that returns it. */
    scrollEl?: string | BaseTocProps['scrollEl'];
}

/** A table of contents that follows the headings on the page. */
export class Toc extends BaseToc {
    constructor(
        props: TocProps & { parts?: PartFunctions<InstanceType<typeof BaseToc>['api']> },
        options?: ComponentOptions
    ) {
        super(props as BaseTocProps, options);
    }

    transformProps({ scrollEl, ...props }: TocProps): BaseTocProps {
        return {
            ...props,
            scrollEl:
                typeof scrollEl === 'string'
                    ? () => (scrollEl ? document.querySelector<HTMLElement>(scrollEl) : null)
                    : scrollEl,
        };
    }
}
