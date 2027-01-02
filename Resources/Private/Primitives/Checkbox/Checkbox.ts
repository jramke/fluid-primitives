import { Checkbox as BaseCheckbox } from 'html-primitives/checkbox';
import { syncEmptyValueInput } from '../../Client';

/** A checkbox. Inside a CheckboxGroup it takes its state from the group. */
export class Checkbox extends BaseCheckbox {
    render(): void {
        super.render();
        syncEmptyValueInput(this, this.api.checked, this.api.disabled);
    }
}
