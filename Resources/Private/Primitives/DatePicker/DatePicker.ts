import { toZoned } from '@internationalized/date';
import * as datePicker from '@zag-js/date-picker';
import type { Attrs } from '@zag-js/vanilla';
import type { BaseProps } from 'html-primitives';
import { normalizeProps, syncEmptyValueInput, ZagComponent } from '../../Client';
import { partAttribute } from '../../Client/src/lib/component-name';
import { buildTranslations, type TranslationTexts } from './src/date-picker.translations';

type DateInput = string | datePicker.DateValue;

const toDate = (date?: DateInput) =>
    typeof date === 'string' ? (date ? datePicker.parse(date) : undefined) : date;

// Zag asks for the id of a label and of an input by index (range mode has two of each), but PHP can
// only send a single string, e.g. the id of the surrounding Field: it names the first one, the
// others derive from it.
const indexedId = (id: string) => (index: number) => (index === 0 ? id : `${id}:${index}`);

type MachineProps = Partial<datePicker.Props> & BaseProps;
type DateProps = 'min' | 'max' | 'defaultFocusedValue' | 'defaultValue';

/** The props of the machine. A date is also an ISO string, a label of the `translations` also a text. */
export interface DatePickerProps extends Omit<
    MachineProps,
    DateProps | 'ids' | 'translations' | 'timeZone'
> {
    /** The first date that can be selected, e.g. `2025-01-31`. */
    min?: DateInput;
    /** The last date that can be selected. */
    max?: DateInput;
    /** The date the calendar starts at while none is selected. */
    defaultFocusedValue?: DateInput;
    /** The selected dates of the first render, a list for every `selectionMode`. */
    defaultValue?: DateInput[];
    /** The IANA time zone dates are evaluated in. The one of the browser by default. */
    timeZone?: string;
    /** The time zone of the server, in which the hidden inputs submit midnight. */
    serverTimeZone?: string;
    /** Ids of elements that exist already, by part. The ones of `label` and `input` name the first of them. */
    ids?: Record<string, string> | datePicker.ElementIds;
    /** The labels: texts by the keys of the language file, or the functions of the machine. */
    translations?: TranslationTexts | datePicker.IntlTranslations;
}

function toElementIds(ids: NonNullable<DatePickerProps['ids']>): datePicker.ElementIds {
    const { label, input, ...rest } = ids as Record<string, unknown>;
    const byIndex = (id: unknown) => (typeof id === 'string' ? indexedId(id) : id);
    return {
        ...rest,
        ...(label ? { label: byIndex(label) } : {}),
        ...(input ? { input: byIndex(input) } : {}),
    } as datePicker.ElementIds;
}

// the parts of the grid and the selects, rendered below and not by the loop over the getters
const OWN_PARTS = new Set([
    'table',
    'tableHeader',
    'tableHead',
    'tableBody',
    'tableRow',
    'rangeText',
    'monthSelect',
    'yearSelect',
]);

/** A date input with a calendar, whose grid this class builds. */
export class DatePicker extends ZagComponent<DatePickerProps, datePicker.Api> {
    static componentName = 'datePicker';
    static zag = datePicker;
    static control = 'input';

    transformProps(props: DatePickerProps): MachineProps {
        const { translations } = props;
        return {
            ...props,
            min: toDate(props.min),
            max: toDate(props.max),
            defaultFocusedValue: toDate(props.defaultFocusedValue),
            defaultValue: props.defaultValue?.map(date => toDate(date)!),
            ids: toElementIds(props.ids ?? {}),
            translations: translations && buildTranslations(translations, props.locale),
            // A calendar highlights "today" for the person looking at it, which Zag's own UTC default
            // gets wrong for part of the day.
            timeZone: props.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
            // Zag writes a date picked in the calendar into the input without an event, but a Field
            // and a Form only learn of a change from one (and read the value once it has settled).
            onValueChange: details => {
                this.optionalPart('input')?.dispatchEvent(new Event('change', { bubbles: true }));
                props.onValueChange?.(details);
            },
        };
    }

    // Fluid keys the parts by `data-value`: the index of a label and an input, the view of the rest
    getPartArgs(part: string, el: HTMLElement): Record<string, unknown> | null {
        if (OWN_PARTS.has(part)) return null;
        const value = super.getPartArgs(part, el)?.value;
        if (part === 'label' || part === 'input') return { index: Number(value ?? 0) };
        if (part === 'presetTrigger') return { value };
        return value === undefined ? {} : { view: value };
    }

    getPartProps(part: string, args: Record<string, unknown>, el?: HTMLElement): Attrs | undefined {
        const props = super.getPartProps(part, args, el);
        if (part === 'input' && props) {
            // The visible input holds the text as typed, the hidden inputs submit the dates.
            const { name: _name, ...rest } = props;
            return rest;
        }
        if (part === 'positioner' && props && this.api.inline) {
            // An `inline` calendar has no trigger to anchor to, so it never gets placed - and the
            // floating styles of an un-placed positioner push it a viewport-height off-screen.
            const { style: _style, ...rest } = props;
            return rest;
        }
        return props;
    }

    render(): void {
        super.render();
        this.renderHiddenInputs();

        // Zag only joins the first and last visible month in range mode, and then also when it is one.
        const { start, end } = this.api.visibleRangeText;
        const rangeText = start === end ? start : `${start} - ${end}`;
        this.parts('rangeText').forEach(el =>
            this.renderPart('rangeText', {}, el, { text: rangeText })
        );

        this.parts('table').forEach(tableEl => {
            const view = tableEl.dataset.value as datePicker.DateView;
            const offset = Number(tableEl.dataset.offset ?? 0);

            // The months of a day view look alike: each gets its own id and is named after its month.
            this.renderPart(
                'table',
                { view, id: offset ? String(offset) : undefined },
                tableEl,
                view === 'day'
                    ? {
                          props: {
                              'aria-label': this.api.getOffset({ months: offset }).visibleRangeText
                                  .start,
                          },
                      }
                    : undefined
            );

            const headEl = this.optionalPart('tableHead', tableEl);
            const bodyEl = this.optionalPart('tableBody', tableEl);
            if (!headEl || !bodyEl) return;
            this.renderPart('tableHead', { view }, headEl);
            this.renderPart('tableBody', { view }, bodyEl);
            this.renderTable(view, offset, headEl, bodyEl);
        });

        const { month, year } = this.api.visibleRange.start;
        this.renderSelect('monthSelect', this.api.getMonths(), month);
        this.renderSelect('yearSelect', this.api.getYears(), year);
    }

    // One hidden input per selected date: while there is none, the empty-value input submits the name.
    // A date goes as the W3C date-time of its midnight in the server's time zone, the
    // format Extbase maps to a DateTime as it is, see DatePickerContext::getHiddenInputValues().
    private renderHiddenInputs() {
        const timeZone: string = this.userProps.serverTimeZone ?? this.machine.prop('timeZone');
        const values =
            this.api.value.length > 0
                ? this.api.value.map(date =>
                      toZoned(date, timeZone)
                          .toString()
                          .replace(/\[.*\]$/, '')
                  )
                : [];
        const inputEls = this.parts<HTMLInputElement>('hiddenInput');
        inputEls.slice(values.length).forEach(inputEl => inputEl.remove());

        values.forEach((value, i) => {
            let inputEl = inputEls[i];
            if (!inputEl) {
                inputEl = this.machine.scope.getDoc().createElement('input');
                inputEl.setAttribute(partAttribute(this.getName(), 'hiddenInput'), this.id);
                if (i > 0) inputEls[i - 1].after(inputEl);
                else this.optionalPart('root')?.append(inputEl);
                inputEls[i] = inputEl;
            }
            this.spreadProps(
                inputEl,
                normalizeProps.input({
                    type: 'hidden',
                    name: this.machine.prop('name'),
                    value,
                    disabled: this.api.disabled,
                })
            );
        });

        syncEmptyValueInput(this, values.length > 0, this.api.disabled);
    }

    // The grid is not part of the server markup: its size depends on the locale, the calendar and
    // the month shown. It is built from what is there instead of from scratch on every render, so
    // the focused cell and the hover state survive the machine's own updates.
    private renderTable(
        view: datePicker.DateView,
        offset: number,
        headEl: Element,
        bodyEl: Element
    ) {
        if (view === 'day') {
            this.renderDayTable(offset, headEl, bodyEl);
            return;
        }

        const grid =
            view === 'month'
                ? this.api.getMonthsGrid({ columns: 4, format: 'short' })
                : this.api.getYearsGrid({ columns: 4 });

        headEl.replaceChildren();
        this.renderRows(view, bodyEl, grid).forEach(([rowEl, cells]) => {
            this.fitChildren<HTMLTableCellElement>(rowEl, 'td', cells.length).forEach((cellEl, i) =>
                this.renderCell(view, cellEl, { ...cells[i] }, cells[i].label)
            );
        });
    }

    private renderDayTable(offset: number, headEl: Element, bodyEl: Element) {
        const view = 'day';
        const weekNumbers = this.api.showWeekNumbers;
        // A cell is outside the range of its own month, not of the whole visible range.
        const { weeks, visibleRange } = this.api.getOffset({ months: offset });

        const [headRowEl] = this.fitChildren<HTMLTableRowElement>(headEl, 'tr', 1);
        this.renderPart('tableRow', { view }, headRowEl);

        const headerEls = this.fitChildren<HTMLTableCellElement>(
            headRowEl,
            'th',
            this.api.weekDays.length + (weekNumbers ? 1 : 0)
        );
        if (weekNumbers) {
            this.renderPart('weekNumberHeaderCell', { view }, headerEls.shift()!, { text: '' });
        }
        this.api.weekDays.forEach((day, i) => {
            this.renderPart('tableHeader', { view, day }, headerEls[i], {
                props: { scope: 'col', 'aria-label': day.long },
                text: day.narrow,
            });
        });

        this.renderRows(view, bodyEl, weeks).forEach(([rowEl, week], weekIndex) => {
            const cellEls = this.fitChildren<HTMLTableCellElement>(
                rowEl,
                'td',
                week.length + (weekNumbers ? 1 : 0)
            );
            if (weekNumbers) {
                this.renderPart('weekNumberCell', { weekIndex, week }, cellEls.shift()!, {
                    text: String(this.api.getWeekNumber(week)),
                });
            }
            week.forEach((value, i) => {
                this.renderCell(view, cellEls[i], { value, visibleRange }, String(value.day));
            });
        });
    }

    /** One `<tr>` per entry of `rows`, paired with the entry it renders. */
    private renderRows<T>(
        view: datePicker.DateView,
        parentEl: Element,
        rows: T[]
    ): [HTMLTableRowElement, T][] {
        return this.fitChildren<HTMLTableRowElement>(parentEl, 'tr', rows.length).map(
            (rowEl, i) => {
                this.renderPart('tableRow', { view }, rowEl);
                return [rowEl, rows[i]];
            }
        );
    }

    // Zag has a getter per view: `dayTableCell` and `dayTableCellTrigger`
    private renderCell(
        view: datePicker.DateView,
        cellEl: HTMLElement,
        args: Record<string, unknown>,
        text: string
    ) {
        this.renderPart(`${view}TableCell`, args, cellEl);
        const [triggerEl] = this.fitChildren<HTMLDivElement>(cellEl, 'div', 1);
        this.renderPart(`${view}TableCellTrigger`, args, triggerEl, { text });
    }

    private renderSelect(
        part: 'monthSelect' | 'yearSelect',
        options: datePicker.Cell[],
        selected: number
    ) {
        const selectEl = this.optionalPart<HTMLSelectElement>(part);
        if (!selectEl) return;
        this.renderPart(part, {}, selectEl);
        this.fitChildren<HTMLOptionElement>(selectEl, 'option', options.length).forEach(
            (optionEl, i) => {
                const { label, value, disabled } = options[i];
                if (optionEl.value !== String(value)) optionEl.value = String(value);
                if (optionEl.textContent !== label) optionEl.textContent = label;
                if (optionEl.disabled !== !!disabled) optionEl.disabled = !!disabled;
            }
        );
        // The options may be new, which resets the selection without Zag's `value` prop changing.
        selectEl.value = String(selected);
    }

    /**
     * Makes `parentEl` hold exactly `count` children of `tag`: it keeps the ones already there,
     * adds the missing ones and removes the extra ones. A child of another tag (the placeholder
     * rows of a skeleton) is replaced.
     */
    private fitChildren<T extends HTMLElement>(parentEl: Element, tag: string, count: number): T[] {
        const children = Array.from(parentEl.children);
        children.slice(count).forEach(child => child.remove());

        return Array.from({ length: count }, (_, i) => {
            const child = children[i];
            if (child?.localName === tag) return child as T;

            const el = parentEl.ownerDocument.createElement(tag) as T;
            if (child) child.replaceWith(el);
            else parentEl.append(el);
            return el;
        });
    }
}
