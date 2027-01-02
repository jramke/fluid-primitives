import { CheckboxGroup as BaseCheckboxGroup } from 'html-primitives/checkbox-group';
import { syncEmptyValueInput } from '../../Client';

export type { CheckboxGroupApi, CheckboxGroupProps } from 'html-primitives/checkbox-group';

/** Checkboxes that share one name and one value, a list. */
export class CheckboxGroup extends BaseCheckboxGroup {
    render(): void {
        super.render();
        syncEmptyValueInput(this, this.api.value.length > 0, this.api.disabled);
    }
}
