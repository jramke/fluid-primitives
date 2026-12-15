import { normalizeProps } from '@croquis/ui';
import { Collapsible as CroquisCollapsible } from '@croquis/ui/collapsible';

/** A section that opens and closes. */
export class Collapsible extends CroquisCollapsible {
    init() {
        super.init();
        // Zag measures only when the state changes, so content open on load would close from a
        // `--height` of 0
        if (this.api.open) this.api.measureSize();
        return this;
    }

    // Fluid's indicator is one per state, `data-value` `open` or `closed`: the one of the other
    // state is hidden
    getPartProps(part: string, args: Record<string, unknown>, el?: HTMLElement) {
        if (part !== 'indicator' || args.value === undefined) return super.getPartProps(part, args, el);
        const active = (args.value === 'open') === this.api.open;
        return normalizeProps.element({
            hidden: active ? undefined : true,
            'data-state': String(args.value),
        });
    }
}
