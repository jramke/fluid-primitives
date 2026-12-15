import { RadioGroup as CroquisRadioGroup } from '@croquis/ui/radio-group';
import { syncEmptyValueInput } from '../../Client';

/** Options of which one is checked. */
export class RadioGroup extends CroquisRadioGroup {
    render(): void {
        super.render();
        syncEmptyValueInput(this, !!this.api.value, this.machine.prop('disabled'));
    }
}
