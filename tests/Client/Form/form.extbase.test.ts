import { afterEach, describe, expect, test, vi } from 'vitest';
import { extbase } from '../../../Resources/Private/Client/src/lib/extbase';
import { Field } from '../../../Resources/Private/Primitives/Field/Field';
import { Form, type FormProps } from '../../../Resources/Private/Primitives/Form/Form';

const instances: Array<{ destroy(): void }> = [];

/** Fields first, then the form - the order the pages hydrate in is not guaranteed either way. */
function mount(html: string, options: { form?: Partial<FormProps> } = {}) {
    document.body.innerHTML = `<form data-form-root="form1" novalidate>${html}</form>`;

    const fields = new Map<string, Field>();
    document.querySelectorAll<HTMLElement>('[data-field-root]').forEach(root => {
        const id = root.dataset.fieldRoot!;
        const name = root.dataset.name!;
        const field = new Field({ id, name });
        field.init();
        fields.set(name, field);
        instances.push(field);
    });

    const form = new Form({ id: 'form1', ...options.form });
    form.init();
    instances.push(form);

    const formEl = document.querySelector('form')!;
    const submit = () =>
        formEl.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    return { form, fields, formEl, submit };
}

const field = (id: string, name: string, control: string) =>
    `<div data-field-root="${id}" data-name="${name}">${control}</div>`;
const input = (id: string, name: string, attributes = '') =>
    `<input id="field:${id}:control" name="${name}" ${attributes}>`;

const settle = (ms = 200) => vi.advanceTimersByTimeAsync(ms);

afterEach(() => {
    instances.splice(0).forEach(instance => instance.destroy());
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

describe('posting a form with extbase', () => {
    function stubPost(status: number, body: object) {
        const posted: FormData[] = [];
        vi.stubGlobal('fetch', async (_url: string, init: RequestInit) => {
            posted.push(init.body as FormData);
            return new Response(JSON.stringify(body), { status });
        });
        return posted;
    }

    const send: FormProps['onSubmit'] = async ({ api, values }) => {
        await extbase.post('/save', values.toObject(), {
            prefix: api.getFieldNamePrefix(),
            objectName: api.getObjectName(),
        });
        return true;
    };

    test('the values go out under the names the Extbase action expects, a 422 lands on the fields', async () => {
        vi.useFakeTimers();
        const posted = stubPost(422, { 'event.title': ['too short'] });
        const { form, fields, submit } = mount(
            field('f-title', 'title', input('f-title', 'title', 'value="ab"')) +
                '<input type="hidden" name="tx_events_list[__trustedProperties]" value="signed">',
            { form: { objectName: 'event', fieldNamePrefix: 'tx_events_list', onSubmit: send } }
        );

        submit();
        await settle();

        // Extbase's own hidden field stays below the plugin prefix, the fields get prefix and object name
        expect([...posted[0].keys()]).toEqual([
            'tx_events_list[__trustedProperties]',
            'tx_events_list[event][title]',
        ]);
        expect(fields.get('title')!.api.errors).toEqual(['too short']);
        expect(form.machine.state.get()).toBe('invalid');
    });

    test('a response that is not a 422 leaves the result to onSubmit', async () => {
        vi.useFakeTimers();
        const posted = stubPost(200, {});
        const { form, submit } = mount(
            field('f-title', 'title', input('f-title', 'title', 'value="ok"')),
            { form: { objectName: 'event', onSubmit: send } }
        );

        submit();
        await settle();

        expect([...posted[0].keys()]).toEqual(['event[title]']);
        expect(form.machine.state.get()).toBe('success');
    });

    test('a 422 body about the object itself becomes the error text of the form, not a field error', async () => {
        vi.useFakeTimers();
        stubPost(422, { event: ['The event is full'] });
        const { form, fields, submit } = mount(
            field('f-title', 'title', input('f-title', 'title', 'value="ok"')),
            { form: { objectName: 'event', onSubmit: send } }
        );

        submit();
        await settle();

        expect(form.api.getErrorText()).toBe('The event is full');
        expect(form.machine.state.get()).toBe('error');
        expect(fields.get('title')!.api.errors).toEqual([]);
    });

    test('a 422 without a message is an error, not a success', async () => {
        vi.useFakeTimers();
        stubPost(422, {});
        const { form, submit } = mount(
            field('f-title', 'title', input('f-title', 'title', 'value="ok"')),
            { form: { objectName: 'event', onSubmit: send } }
        );

        submit();
        await settle();

        expect(form.machine.state.get()).toBe('error');
    });
});
