import { Switch as BaseSwitch } from 'html-primitives/switch';
import { syncEmptyValueInput, type PartOwner } from '../../Client';
import { stateIndicatorProps } from '../../Client/src/lib/state-indicator';

/** An on and off setting. */
export class Switch extends BaseSwitch {
    getPartProps(part: string, args: Record<string, unknown>, el?: HTMLElement) {
        if (part !== 'indicator') return super.getPartProps(part, args, el);
        const state = String(args.value ?? '');
        return {
            'aria-hidden': true,
            ...stateIndicatorProps(state, (state === 'checked') === this.api.checked),
        };
    }

    render(): void {
        super.render();
        // not a part of Zag's, so the loop over its getters leaves it out
        for (const el of (this as PartOwner).parts('indicator')) {
            this.renderPart('indicator', this.getPartArgs('indicator', el) ?? {}, el);
        }
        syncEmptyValueInput(this, this.api.checked, this.api.disabled);
    }
}
