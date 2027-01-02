import { RadioGroup as BaseRadioGroup } from 'html-primitives/radio-group';
import { syncEmptyValueInput } from '../../Client';

/** Options of which one is checked. */
export class RadioGroup extends BaseRadioGroup {
    render(): void {
        super.render();
        syncEmptyValueInput(this, !!this.api.value, this.machine.prop('disabled'));
    }
}
