import type { ComponentOptions, PartFunctions } from 'html-primitives';
import {
    Form as BaseForm,
    type FormApi as BaseFormApi,
    type FormProps as BaseFormProps,
    type FormSubmitResult,
    type FormValues,
} from 'html-primitives/form';
import { ExtbaseValidationError } from '../../Client';

export type {
    FormErrors,
    FormSubmitResult,
    FormValidation,
    FormValueLeaf,
    FormValues,
    FormValuesObject,
    FormValueTree,
} from 'html-primitives/form';

/** The api of a form, with the names Extbase expects. */
export interface FormApi extends BaseFormApi {
    /** The Extbase argument namespace (`tx_events_list`) of the action the form submits to. */
    getFieldNamePrefix(): string | undefined;
}

export interface FormProps extends Omit<BaseFormProps, 'onSubmit'> {
    /**
     * The Extbase argument namespace (`tx_events_list`) `post()` prefixes the field names with. Set by
     * the server from the plugin the form submits to.
     */
    fieldNamePrefix?: string;
    /**
     * Called with the values once the form is valid and submitted. Return `true` for success,
     * `false` for an error, or field errors to mark the form invalid. Send the values with
     * `extbase.post(api.getAction(), values.toObject(), { prefix: api.getFieldNamePrefix(), objectName: api.getObjectName() })`:
     * a 422 JSON response of `JsonValidationErrorsTrait` it throws is mapped to field errors, or to the
     * error text of the form for the errors of the object itself.
     */
    onSubmit?: (details: {
        values: FormValues;
        api: FormApi;
        event: Event;
    }) => Promise<FormSubmitResult> | FormSubmitResult;
}

/** A form that validates its fields together and submits them, also to an Extbase action. */
export class Form extends BaseForm {
    constructor(props: FormProps & { parts?: PartFunctions<FormApi> }, options?: ComponentOptions) {
        super(props as ConstructorParameters<typeof BaseForm>[0], options);
    }

    get api(): FormApi {
        return super.api as FormApi;
    }

    transformProps(props: BaseFormProps): BaseFormProps {
        const onSubmit = props.onSubmit;
        if (!onSubmit) return props;
        return {
            ...props,
            onSubmit: async details => {
                try {
                    return await onSubmit(details);
                } catch (error) {
                    if (!(error instanceof ExtbaseValidationError)) throw error;
                    // without a message the form is not valid either, an empty result means success
                    return Object.keys(error.errors).length > 0 && error.errors;
                }
            },
        };
    }

    initApi(): FormApi {
        const { fieldNamePrefix } = this.userProps as FormProps;
        return { ...super.initApi(), getFieldNamePrefix: () => fieldNamePrefix };
    }
}
