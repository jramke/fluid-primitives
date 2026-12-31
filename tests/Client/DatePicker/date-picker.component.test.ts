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
                <thead data-date-picker-table-header="d1"></thead>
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
            tableHead: ({ next }) => ({ ...next(), title: 'Weekday' }),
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

    const [weekNumber, sunday] = table.tBodies[0].rows[1].cells;
    expect([weekNumber.title, Number(weekNumber.textContent) > 0]).toEqual(['Week', true]);
    const trigger = sunday.firstElementChild as HTMLElement;
    expect([trigger.title, trigger.textContent]).toEqual(['2026-02-08', '8']);
});
