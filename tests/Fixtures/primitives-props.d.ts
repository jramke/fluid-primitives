// Written by `vendor/bin/typo3 ui:types`, which overwrites every change.
// prettier-ignore
import 'fluid-primitives';

// prettier-ignore
declare module 'fluid-primitives' {
    interface HydrationProps {
        "primitives:accordion": {
            multiple: boolean;
            collapsible?: boolean;
            defaultValue?: string[];
            hiddenUntilFound?: boolean;
            disabled?: boolean;
            orientation: "horizontal" | "vertical";
        };
        "primitives:button": {
            disabled: boolean;
            loading: boolean;
            focusableWhenDisabled: boolean;
        };
        "primitives:checkbox": {
            disabled?: boolean;
            invalid?: boolean;
            required?: boolean;
            defaultChecked: any;
            name?: string;
            form?: string;
            readOnly?: boolean;
            value: string;
        };
        "primitives:checkboxGroup": {
            defaultValue?: string[];
            name?: string;
            form?: string;
            disabled?: boolean;
            readOnly?: boolean;
            required?: boolean;
            invalid?: boolean;
            maxSelectedValues?: number;
        };
        "primitives:clipboard": {
            value: string;
            timeout: number;
            translations: {
                triggerLabel: {
                    copied: string;
                    idle: string;
                };
            };
        };
        "primitives:collapsible": {
            defaultOpen: boolean;
            disabled?: boolean;
            hiddenUntilFound?: boolean;
            collapsedHeight?: string;
            collapsedWidth?: string;
        };
        "primitives:combobox": {
            collection: import('fluid-primitives').CollectionWire<any>;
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
            inputBehavior: "autohighlight" | "autocomplete" | "none";
            selectionBehavior?: "clear" | "replace" | "preserve";
            popupType: "listbox" | "dialog";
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
        "primitives:datePicker": {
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
            selectionMode: "single" | "multiple" | "range";
            maxSelectedDates?: number;
            placeholder?: string;
            defaultView: "day" | "month" | "year";
            minView: "day" | "month" | "year";
            maxView: "day" | "month" | "year";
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
        "primitives:dialog": {
            trapFocus: boolean;
            preventScroll: boolean;
            modal: boolean;
            restoreFocus: boolean;
            closeOnInteractOutside: boolean;
            closeOnEscape: boolean;
            role: "dialog" | "alertdialog";
            defaultOpen: boolean;
        };
        "primitives:field": {
            name: string;
            disabled?: boolean;
            invalid?: boolean;
            required?: boolean;
            readOnly?: boolean;
            defaultValue?: any;
            validationMode?: "auto" | "onSubmit" | "onBlur" | "onChange";
            listenTo?: string[];
        };
        "primitives:fieldArray": {
            name: string;
            itemCount: number;
            minItems?: number;
            maxItems?: number;
            translations: {
                rowAdded: false | string;
                rowRemoved: false | string;
            };
        };
        "primitives:fieldset": {
            disabled?: boolean;
            invalid?: boolean;
        };
        "primitives:fileUpload": {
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
            capture?: "user" | "environment";
            directory: boolean;
            translations: {
                deleteFile: string;
                dropzone: string;
                fileDeleted: string;
                filesAdded: string;
                itemPreview: string;
            };
        };
        "primitives:form": {
            objectName?: string;
            validationMode: "auto" | "onSubmit" | "onBlur" | "onChange";
            inputDebounceMs?: number;
            fieldNamePrefix: string;
        };
        "primitives:input": {
            name?: string;
            disabled?: boolean;
            invalid?: boolean;
            required?: boolean;
            readOnly?: boolean;
            defaultValue: string;
            maxLength?: number;
            maxLengthBehavior: "block" | "warn" | "invalid";
            pattern?: string;
            inputMode?: "none" | "text" | "tel" | "url" | "email" | "numeric" | "decimal" | "search";
            translations: {
                wordCount: string;
                wordCountOver: string;
            };
            announce: boolean;
            announceDebounce: number;
        };
        "primitives:menu": {
            closeOnSelect: boolean;
            popupType: "menu" | "dialog";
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
        "primitives:navigationMenu": {
            orientation: "horizontal" | "vertical";
            defaultValue: string;
            openDelay: number;
            closeDelay: number;
            disableHoverTrigger?: boolean;
            disableClickTrigger?: boolean;
            disablePointerLeaveClose?: boolean;
        };
        "primitives:numberInput": {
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
            inputMode: "text" | "tel" | "numeric" | "decimal";
            pattern: string;
            translations: {
                decrementLabel: string;
                incrementLabel: string;
                roleDescription: string;
            };
            locale?: string;
        };
        "primitives:pagination": {
            defaultPageSize: number;
            siblingCount: number;
            boundaryCount: number;
            fetchUrl?: string;
            translations: {
                firstTriggerLabel: string;
                itemLabel: {
                    last?: string;
                    other: string;
                } | string;
                lastTriggerLabel: string;
                nextTriggerLabel: string;
                previousTriggerLabel: string;
                rootLabel: string;
            };
            count: number;
            defaultPage: number;
            pageUrls?: Record<number, string>;
            type: "button" | "link";
        };
        "primitives:passwordInput": {
            disabled?: boolean;
            invalid?: boolean;
            required?: boolean;
            readOnly?: boolean;
            name?: string;
            defaultVisible: boolean;
            autoComplete: "current-password" | "new-password";
            ignorePasswordManagers: boolean;
            translations: {
                visibilityTrigger: {
                    hidden: string;
                    visible: string;
                };
            };
        };
        "primitives:popover": {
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
        "primitives:radioGroup": {
            defaultValue?: string;
            name?: string;
            form?: string;
            disabled?: boolean;
            readOnly?: boolean;
            required?: boolean;
            orientation: "horizontal" | "vertical";
            invalid?: boolean;
        };
        "primitives:scrollArea": {};
        "primitives:select": {
            collection: import('fluid-primitives').CollectionWire<any>;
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
            popupType: "listbox" | "dialog";
            deselectable?: boolean;
            translations: {
                clearTriggerLabel: string;
                itemAnnouncement: {
                    other: string;
                    selected: string;
                };
            };
        };
        "primitives:separator": {};
        "primitives:slider": {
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
            orientation: "horizontal" | "vertical";
            origin: "start" | "center" | "end";
            thumbAlignment: "contain" | "center";
            thumbSize?: any;
            thumbLabels?: string[];
            thumbCollisionBehavior: "none" | "push" | "swap";
        };
        "primitives:switch": {
            disabled?: boolean;
            invalid?: boolean;
            required?: boolean;
            defaultChecked: boolean;
            name?: string;
            form?: string;
            readOnly?: boolean;
            value: string;
        };
        "primitives:tabs": {
            loopFocus: boolean;
            defaultValue?: string;
            orientation: "horizontal" | "vertical";
            activationMode: "automatic" | "manual";
            virtualFocus: boolean;
            deselectable?: boolean;
        };
        "primitives:textarea": {
            name?: string;
            disabled?: boolean;
            invalid?: boolean;
            required?: boolean;
            readOnly?: boolean;
            defaultValue: string;
            maxLength?: number;
            maxLengthBehavior: "block" | "warn" | "invalid";
            submitOn?: "enter" | "mod+enter";
            translations: {
                wordCount: string;
                wordCountOver: string;
            };
            announce: boolean;
            announceDebounce: number;
        };
        "primitives:toast": {};
        "primitives:toaster": {
            placement: "top-start" | "top" | "top-end" | "bottom-start" | "bottom" | "bottom-end";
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
        "primitives:toc": {
            items: any;
            defaultActiveIds?: string[];
            rootMargin: string;
            threshold: number[] | number;
            multiple: boolean;
            scrollEl?: string;
            autoScroll: boolean;
            scrollBehavior: "auto" | "instant" | "smooth";
        };
        "primitives:toggle": {
            defaultPressed: boolean;
            disabled?: boolean;
        };
        "primitives:toggleGroup": {
            defaultValue?: string[];
            disabled?: boolean;
            multiple: boolean;
            deselectable: boolean;
            loopFocus: boolean;
            rovingFocus: boolean;
            orientation: "horizontal" | "vertical";
        };
        "primitives:tooltip": {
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
