import * as datePicker from '@zag-js/date-picker';
import { afterEach, expect, test } from 'vitest';
import { DatePicker } from '../../../Resources/Private/Primitives/DatePicker/DatePicker';

let instance: DatePicker | undefined;

afterEach(() => {
    instance?.destroy();
    instance = undefined;
    document.body.innerHTML = '';
});

test('builds the grid of a month and its selects, with what `parts` makes of them', () => {
    document.body.innerHTML = `
        <div data-date-picker-root="d1">
            <select data-date-picker-month-select="d1"></select>
            <table data-date-picker-table="d1" data-value="day">
                <thead data-date-picker-table-head="d1"></thead>
                <tbody data-date-picker-table-body="d1"></tbody>
            </table>
        </div>`;

    instance = new DatePicker({
        id: 'd1',
        inline: true,
        locale: 'en-US',
        timeZone: 'UTC',
        serverTimeZone: 'UTC',
        showWeekNumbers: true,
        defaultFocusedValue: datePicker.parse('2026-02-10'),
        parts: {
            monthSelect: ({ next }) => ({ ...next(), title: 'Month' }),
            tableHeader: ({ next }) => ({ ...next(), title: 'Weekday' }),
            weekNumberCell: ({ next }) => ({ ...next(), title: 'Week' }),
            dayTableCellTrigger: ({ args, next }) => ({
                ...next(),
                title: String((args as { value: unknown }).value),
            }),
        },
    } as ConstructorParameters<typeof DatePicker>[0]).init();

    const select = document.querySelector('select')!;
    expect([select.title, select.value, select.options.length]).toEqual(['Month', '2', 12]);

    const table = document.querySelector('table')!;
    expect(table.getAttribute('aria-label')).toBe('February 2026');
    const heads = [...table.tHead!.rows[0].cells];
    expect(heads.map(el => el.textContent)).toEqual(['', 'S', 'M', 'T', 'W', 'T', 'F', 'S']);
    expect(heads.map(el => el.title)).toEqual(['', ...Array(7).fill('Weekday')]);
    // the names of Zag: `tableHead` is the `<thead>`, `tableHeader` a weekday
    expect(heads[1].hasAttribute('data-date-picker-table-header')).toBe(true);
    expect(table.tHead!.getAttribute('aria-hidden')).toBe('true');

    const [weekNumber, sunday] = table.tBodies[0].rows[1].cells;
    expect([weekNumber.title, Number(weekNumber.textContent) > 0]).toEqual(['Week', true]);
    const trigger = sunday.firstElementChild as HTMLElement;
    expect([trigger.title, trigger.textContent]).toEqual(['2026-02-08', '8']);
});

test('submits each selected date in one hidden input, also after the date changes', async () => {
    document.body.innerHTML = '<form><div data-date-picker-root="d1"></div></form>';
    instance = new DatePicker({
        id: 'd1',
        name: 'birthday',
        locale: 'en-US',
        timeZone: 'UTC',
        serverTimeZone: 'UTC',
        defaultValue: datePicker.parse(['2026-02-10']),
    } as ConstructorParameters<typeof DatePicker>[0]).init();
    const submitted = () =>
        new FormData(document.querySelector('form')!)
            .getAll('birthday')
            .map(value => String(value).slice(0, 10));
    expect(submitted()).toEqual(['2026-02-10']);

    instance.api.setValue(datePicker.parse(['2026-02-11']));
    await expect.poll(submitted).toEqual(['2026-02-11']);

    instance.api.clearValue();
    await expect.poll(submitted).toEqual([]);
});

test('takes the dates, ids and labels as the server writes them, and a script its own', () => {
    document.body.innerHTML = '<div data-date-picker-root="d1"></div>';
    const dayCell = () => 'Pick';
    instance = new DatePicker({
        id: 'd1',
        locale: 'en-US',
        min: '2026-02-01',
        max: '2026-02-20',
        defaultFocusedValue: datePicker.parse('2026-02-15'),
        defaultValue: ['2026-02-10'],
        ids: { label: 'field-label', control: 'box' },
        translations: { monthSelect: 'Month', triggerOpen: 'Open', dayCell },
    }).init();

    const prop = (name: string) => instance!.machine.prop(name);
    const date = datePicker.parse;
    expect(prop('min')).toEqual(date('2026-02-01'));
    expect(prop('max')).toEqual(date('2026-02-20'));
    expect(prop('defaultFocusedValue')).toEqual(date('2026-02-15'));
    expect(instance.api.valueAsString).toEqual(['02/10/2026']);
    expect(prop('timeZone')).toBe(Intl.DateTimeFormat().resolvedOptions().timeZone);
    expect([prop('ids').label(0), prop('ids').label(1)]).toEqual(['field-label', 'field-label:1']);
    expect(prop('ids').control).toBe('box');
    expect(prop('translations').trigger(false)).toBe('Open');
    expect(prop('translations').dayCell).toBe(dayCell);

    instance.updateProps({ min: '2026-02-05' });
    expect(prop('min')).toEqual(date('2026-02-05'));
    expect(prop('max')).toEqual(date('2026-02-20'));
});
