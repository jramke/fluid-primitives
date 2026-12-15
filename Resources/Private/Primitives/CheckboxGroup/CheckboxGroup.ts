import { CheckboxGroup as CroquisCheckboxGroup } from '@croquis/ui/checkbox-group';
import { syncEmptyValueInput } from '../../Client';

export type { CheckboxGroupApi, CheckboxGroupProps } from '@croquis/ui/checkbox-group';

/** Checkboxes that share one name and one value, a list. */
export class CheckboxGroup extends CroquisCheckboxGroup {
    render(): void {
        super.render();
        syncEmptyValueInput(this, this.api.value.length > 0, this.api.disabled);
    }
}
