import { FieldArray as CroquisFieldArray } from '@croquis/ui/field-array';
import { destroyComponentsWithin, Template } from '../../Client';

export type {
    FieldArrayAnnounceInfo,
    FieldArrayAnnounceTranslation,
    FieldArrayApi,
    FieldArrayProps,
} from '@croquis/ui/field-array';

/** Rows of fields the user adds and removes. */
export class FieldArray extends CroquisFieldArray {
    // Fluid's template: it knows the components and the portals PHP rendered inside the row
    createRow(index: number): HTMLElement | null {
        if (!this.hydrator.query('itemTemplate')) return null;
        return new Template(this.hydrator, 'itemTemplate', { value: String(index) }).root;
    }

    destroyRow(row: HTMLElement): void {
        destroyComponentsWithin(row);
    }
}
