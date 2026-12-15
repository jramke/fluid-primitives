import { Switch as CroquisSwitch } from '@croquis/ui/switch';
import { syncEmptyValueInput } from '../../Client';
import { stateIndicatorProps } from '../../Client/src/lib/state-indicator';

/** An on and off setting. */
export class Switch extends CroquisSwitch {
    render(): void {
        super.render();
        // not a part of Zag's
        for (const el of this.hydrator.queryAll('indicator')) {
            const state = el.dataset.value ?? '';
            this.spreadProps(el, {
                'aria-hidden': true,
                ...stateIndicatorProps(state, (state === 'checked') === this.api.checked),
            });
        }
        syncEmptyValueInput(this, this.api.checked, this.api.disabled);
    }
}
