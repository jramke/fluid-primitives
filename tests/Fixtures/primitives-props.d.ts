// Written by `vendor/bin/typo3 ui:types`, which overwrites every change.
// Hash: 698f8b1db295ff0857b6e7b714147561

export {};

declare global {
    namespace Jramke.FluidPrimitives.Domain.Dto {
        type ListCollection = import('fluid-primitives').CollectionWire<any>;
        type TocItem = {
            depth: number;
            label: string;
            value: string;
        };
    }
    namespace Jramke.FluidPrimitives.Enum {
        type ComboboxInputBehavior = 'autohighlight' | 'autocomplete' | 'none';
        type ComboboxSelectionBehavior = 'clear' | 'replace' | 'preserve';
        type DatePickerSelectionMode = 'single' | 'multiple' | 'range';
        type DatePickerView = 'day' | 'month' | 'year';
        type DialogRole = 'dialog' | 'alertdialog';
        type FileUploadCapture = 'user' | 'environment';
        type InputMode =
            'none' | 'text' | 'tel' | 'url' | 'email' | 'numeric' | 'decimal' | 'search';
        type MaxLengthBehavior = 'block' | 'warn' | 'invalid';
        type MenuPopupType = 'menu' | 'dialog';
        type NumberInputMode = 'text' | 'tel' | 'numeric' | 'decimal';
        type Orientation = 'horizontal' | 'vertical';
        type PaginationType = 'button' | 'link';
        type PasswordAutoComplete = 'current-password' | 'new-password';
        type PopupType = 'listbox' | 'dialog';
        type ScrollBehavior = 'auto' | 'instant' | 'smooth';
        type SliderOrigin = 'start' | 'center' | 'end';
        type SliderThumbAlignment = 'contain' | 'center';
        type SliderThumbCollisionBehavior = 'none' | 'push' | 'swap';
        type TabsActivationMode = 'automatic' | 'manual';
        type TextareaSubmitOn = 'enter' | 'mod+enter';
        type ToastPlacement =
            'top-start' | 'top' | 'top-end' | 'bottom-start' | 'bottom' | 'bottom-end';
        type ValidationMode = 'auto' | 'onSubmit' | 'onBlur' | 'onChange';
    }
}

declare module 'fluid-primitives' {
    interface HydrationProps {
        'primitives:accordion': {
            multiple: boolean;
            collapsible?: boolean;
            defaultValue?: string[];
            hiddenUntilFound?: boolean;
            disabled?: boolean;
            orientation: globalThis.Jramke.FluidPrimitives.Enum.Orientation;
        };
        'primitives:button': {
            disabled: boolean;
            loading: boolean;
            focusableWhenDisabled: boolean;
        };
        'primitives:checkbox': {
            disabled?: boolean;
            invalid?: boolean;
            required?: boolean;
            defaultChecked: any;
            name?: string;
            form?: string;
            readOnly?: boolean;
            value: string;
        };
        'primitives:checkboxGroup': {
            defaultValue?: string[];
            name?: string;
            form?: string;
            disabled?: boolean;
            readOnly?: boolean;
            required?: boolean;
            invalid?: boolean;
            maxSelectedValues?: number;
        };
        'primitives:clipboard': {
            value: string;
            timeout: number;
            translations: {
                triggerLabel: {
                    copied: string;
                    idle: string;
                };
            };
        };
        'primitives:collapsible': {
            defaultOpen: boolean;
            disabled?: boolean;
            hiddenUntilFound?: boolean;
            collapsedHeight?: string;
            collapsedWidth?: string;
        };
        'primitives:combobox': {
            collection: globalThis.Jramke.FluidPrimitives.Domain.Dto.ListCollection;
            name?: string;
            form?: string;
            disabled?: boolean;
            invalid?: boolean;
            readOnly?: boolean;
            required?: boolean;
            placeholder?: string;
            defaultOpen: boolean;
            defaultValue?: string[];
            defaultInputValue?: string;
            defaultHighlightedValue?: string;
            openOnClick: boolean;
            openOnKeyPress: boolean;
            openOnChange: boolean;
            closeOnSelect?: boolean;
            loopFocus: boolean;
            multiple?: boolean;
            allowCustomValue: boolean;
            alwaysSubmitOnEnter: boolean;
            inputBehavior: globalThis.Jramke.FluidPrimitives.Enum.ComboboxInputBehavior;
            selectionBehavior?: globalThis.Jramke.FluidPrimitives.Enum.ComboboxSelectionBehavior;
            popupType: globalThis.Jramke.FluidPrimitives.Enum.PopupType;
            autoFocus?: boolean;
            positioning: any;
            translations: {
                clearTriggerLabel: string;
                loading: string;
                noResults: string;
                resultsCount: {
                    one: string;
                    other: string;
                };
                triggerLabel: string;
            };
            loading?: boolean;
            searchUrl?: string;
        };
        'primitives:datePicker': {
            locale?: string;
            timeZone?: string;
            name?: string;
            disabled?: boolean;
            readOnly?: boolean;
            required?: boolean;
            invalid?: boolean;
            outsideDaySelectable: boolean;
            closeOnSelect: boolean;
            openOnClick: boolean;
            numOfMonths?: number;
            startOfWeek: number;
            fixedWeeks?: boolean;
            showWeekNumbers?: boolean;
            selectionMode: globalThis.Jramke.FluidPrimitives.Enum.DatePickerSelectionMode;
            maxSelectedDates?: number;
            placeholder?: string;
            defaultView: globalThis.Jramke.FluidPrimitives.Enum.DatePickerView;
            minView: globalThis.Jramke.FluidPrimitives.Enum.DatePickerView;
            maxView: globalThis.Jramke.FluidPrimitives.Enum.DatePickerView;
            positioning: any;
            defaultOpen: boolean;
            inline: boolean;
            translations: {
                clearTrigger: string;
                content: string;
                dayCell: string;
                dayCellInRange: string;
                dayCellRangeEnd: string;
                dayCellRangeStart: string;
                dayCellSelected: string;
                dayCellUnavailable: string;
                monthSelect: string;
                nextTriggerDay: string;
                nextTriggerMonth: string;
                nextTriggerYear: string;
                placeholderDay: string;
                placeholderMonth: string;
                placeholderYear: string;
                presetTrigger: string;
                previousTriggerDay: string;
                previousTriggerMonth: string;
                previousTriggerYear: string;
                triggerClose: string;
                triggerOpen: string;
                viewTriggerDay: string;
                viewTriggerMonth: string;
                viewTriggerToDay: string;
                viewTriggerToMonth: string;
                viewTriggerToYear: string;
                viewTriggerYear: string;
                weekColumnHeader: string;
                weekNumberCell: string;
                yearSelect: string;
            };
            defaultValue?: string[];
            min?: string;
            max?: string;
            defaultFocusedValue?: string;
            serverTimeZone: string;
        };
        'primitives:dialog': {
            trapFocus: boolean;
            preventScroll: boolean;
            modal: boolean;
            restoreFocus: boolean;
            closeOnInteractOutside: boolean;
            closeOnEscape: boolean;
            role: globalThis.Jramke.FluidPrimitives.Enum.DialogRole;
            defaultOpen: boolean;
        };
        'primitives:field': {
            name: string;
            disabled?: boolean;
            invalid?: boolean;
            required?: boolean;
            readOnly?: boolean;
            defaultValue?: any;
            validationMode?: globalThis.Jramke.FluidPrimitives.Enum.ValidationMode;
            listenTo?: string[];
        };
        'primitives:fieldArray': {
            name: string;
            itemCount: number;
            minItems?: number;
            maxItems?: number;
            translations: {
                rowAdded: false | string;
                rowRemoved: false | string;
            };
        };
        'primitives:fieldset': {
            disabled?: boolean;
            invalid?: boolean;
        };
        'primitives:fileUpload': {
            name?: string;
            disabled?: boolean;
            invalid?: boolean;
            required?: boolean;
            readOnly?: boolean;
            accept?: any;
            allowDrop: boolean;
            maxFiles: number;
            existingFilesCount: number;
            maxFileSize?: number;
            minFileSize?: number;
            preventDocumentDrop: boolean;
            capture?: globalThis.Jramke.FluidPrimitives.Enum.FileUploadCapture;
            directory: boolean;
            translations: {
                deleteFile: string;
                dropzone: string;
                fileDeleted: string;
                filesAdded: string;
                itemPreview: string;
            };
        };
        'primitives:form': {
            objectName?: string;
            validationMode: globalThis.Jramke.FluidPrimitives.Enum.ValidationMode;
            inputDebounceMs?: number;
            fieldNamePrefix: string;
        };
        'primitives:input': {
            translations: {
                wordCount: string;
                wordCountOver: string;
            };
        };
        'primitives:menu': {
            closeOnSelect: boolean;
            popupType: globalThis.Jramke.FluidPrimitives.Enum.MenuPopupType;
            autoHighlight?: boolean | string;
            typeahead: boolean;
            loopFocus: boolean;
            positioning: any;
            defaultOpen: boolean;
            defaultHighlightedValue?: string;
            defaultTriggerValue?: string;
            ariaLabel?: string;
            parentId?: string;
        };
        'primitives:navigationMenu': {
            orientation: globalThis.Jramke.FluidPrimitives.Enum.Orientation;
            defaultValue: string;
            openDelay: number;
            closeDelay: number;
            disableHoverTrigger?: boolean;
            disableClickTrigger?: boolean;
            disablePointerLeaveClose?: boolean;
        };
        'primitives:numberInput': {
            disabled?: boolean;
            invalid?: boolean;
            required?: boolean;
            readOnly?: boolean;
            name?: string;
            form?: string;
            defaultValue?: number;
            min?: number;
            max?: number;
            step?: number;
            smallStep?: number;
            largeStep?: number;
            allowMouseWheel?: boolean;
            allowOutOfRange: boolean;
            focusInputOnChange: boolean;
            spinOnPress: boolean;
            formatOptions?: any;
            inputMode: globalThis.Jramke.FluidPrimitives.Enum.NumberInputMode;
            pattern: string;
            translations: {
                decrementLabel: string;
                incrementLabel: string;
                roleDescription: string;
            };
            locale?: string;
        };
        'primitives:pagination': {
            defaultPageSize: number;
            siblingCount: number;
            boundaryCount: number;
            fetchUrl?: string;
            translations: {
                firstTriggerLabel: string;
                itemLabel:
                    | {
                          last?: string;
                          other: string;
                      }
                    | string;
                lastTriggerLabel: string;
                nextTriggerLabel: string;
                previousTriggerLabel: string;
                rootLabel: string;
            };
            count: number;
            defaultPage: number;
            pageUrls?: { [key: number]: string };
            type: globalThis.Jramke.FluidPrimitives.Enum.PaginationType;
        };
        'primitives:passwordInput': {
            disabled?: boolean;
            invalid?: boolean;
            required?: boolean;
            readOnly?: boolean;
            name?: string;
            defaultVisible: boolean;
            autoComplete: globalThis.Jramke.FluidPrimitives.Enum.PasswordAutoComplete;
            ignorePasswordManagers: boolean;
            translations: {
                visibilityTrigger: {
                    hidden: string;
                    visible: string;
                };
            };
        };
        'primitives:popover': {
            modal: boolean;
            portalled: boolean;
            autoFocus: boolean;
            restoreFocus: boolean;
            closeOnInteractOutside: boolean;
            closeOnEscape: boolean;
            positioning?: any;
            defaultOpen: boolean;
            translations: {
                closeTriggerLabel: string;
            };
        };
        'primitives:radioGroup': {
            defaultValue?: string;
            name?: string;
            form?: string;
            disabled?: boolean;
            readOnly?: boolean;
            required?: boolean;
            orientation: globalThis.Jramke.FluidPrimitives.Enum.Orientation;
            invalid?: boolean;
        };
        'primitives:scrollArea': {};
        'primitives:select': {
            collection: globalThis.Jramke.FluidPrimitives.Domain.Dto.ListCollection;
            name?: string;
            form?: string;
            disabled?: boolean;
            invalid?: boolean;
            readOnly?: boolean;
            required?: boolean;
            closeOnSelect: boolean;
            positioning: any;
            alignItemWithTrigger: boolean;
            defaultValue?: string[];
            defaultHighlightedValue?: string;
            loopFocus: boolean;
            multiple?: boolean;
            defaultOpen: boolean;
            popupType: globalThis.Jramke.FluidPrimitives.Enum.PopupType;
            deselectable?: boolean;
            translations: {
                clearTriggerLabel: string;
                itemAnnouncement: {
                    other: string;
                    selected: string;
                };
            };
        };
        'primitives:separator': {};
        'primitives:slider': {
            disabled?: boolean;
            readOnly?: boolean;
            invalid?: boolean;
            name?: string;
            form?: string;
            defaultValue?: number[];
            min: number;
            max: number;
            step: number;
            largeStep?: number;
            minStepsBetweenThumbs: number;
            orientation: globalThis.Jramke.FluidPrimitives.Enum.Orientation;
            origin: globalThis.Jramke.FluidPrimitives.Enum.SliderOrigin;
            thumbAlignment: globalThis.Jramke.FluidPrimitives.Enum.SliderThumbAlignment;
            thumbSize?: any;
            thumbLabels?: string[];
            thumbCollisionBehavior: globalThis.Jramke.FluidPrimitives.Enum.SliderThumbCollisionBehavior;
        };
        'primitives:switch': {
            disabled?: boolean;
            invalid?: boolean;
            required?: boolean;
            defaultChecked: boolean;
            name?: string;
            form?: string;
            readOnly?: boolean;
            value: string;
        };
        'primitives:tabs': {
            loopFocus: boolean;
            defaultValue?: string;
            orientation: globalThis.Jramke.FluidPrimitives.Enum.Orientation;
            activationMode: globalThis.Jramke.FluidPrimitives.Enum.TabsActivationMode;
            virtualFocus: boolean;
            deselectable?: boolean;
        };
        'primitives:textarea': {
            translations: {
                wordCount: string;
                wordCountOver: string;
            };
        };
        'primitives:toast': {};
        'primitives:toaster': {
            placement: globalThis.Jramke.FluidPrimitives.Enum.ToastPlacement;
            overlap: boolean;
            max: number;
            gap: number;
            offsets: any;
            duration?: number;
            removeDelay: number;
            pauseOnPageIdle: boolean;
            swipeDirections?: string[];
            hotkey?: string[];
            translations: {
                closeTriggerLabel: string;
                groupLabel: string;
            };
        };
        'primitives:toc': {
            items: any;
            defaultActiveIds?: string[];
            rootMargin: string;
            threshold: number[] | number;
            multiple: boolean;
            scrollEl?: string;
            autoScroll: boolean;
            scrollBehavior: globalThis.Jramke.FluidPrimitives.Enum.ScrollBehavior;
        };
        'primitives:toggle': {
            defaultPressed: boolean;
            disabled?: boolean;
        };
        'primitives:toggleGroup': {
            defaultValue?: string[];
            disabled?: boolean;
            multiple: boolean;
            deselectable: boolean;
            loopFocus: boolean;
            rovingFocus: boolean;
            orientation: globalThis.Jramke.FluidPrimitives.Enum.Orientation;
        };
        'primitives:tooltip': {
            defaultOpen: boolean;
            disabled: boolean;
            openDelay: number;
            closeDelay: number;
            closeOnPointerDown: boolean;
            closeOnEscape: boolean;
            closeOnScroll: boolean;
            closeOnClick: boolean;
            interactive: boolean;
            positioning?: any;
        };
    }
}
