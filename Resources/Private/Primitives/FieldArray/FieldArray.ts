import { FieldArray as BaseFieldArray } from 'html-primitives/field-array';
import { destroyComponentsWithin, Template } from '../../Client';

export type {
    FieldArrayAnnounceInfo,
    FieldArrayAnnounceTranslation,
    FieldArrayApi,
    FieldArrayProps,
} from 'html-primitives/field-array';

/** Rows of fields the user adds and removes. */
export class FieldArray extends BaseFieldArray {
    // Fluid's template: it knows the components and the portals PHP rendered inside the row
    createRow(index: number): HTMLElement | null {
        if (!this.hydrator.query('itemTemplate')) return null;
        return new Template(this.hydrator, 'itemTemplate', { value: String(index) }).root;
    }

    destroyRow(row: HTMLElement): void {
        destroyComponentsWithin(row);
    }
}
