import * as pagination from '@zag-js/pagination';
import type { Attrs } from '@zag-js/vanilla';
import type { WithTexts } from 'html-primitives';
import {
    Component,
    Machine,
    normalizeProps,
    registerClientPropConverters,
    Template,
    translation,
    type ClientPropConverterMap,
    type ConverterMachineProps,
} from '../../Client';
import { warn } from '../../Client/src/lib/debug';

const paginationPropConverters = {
    // PHP sends a map of page numbers, which this only tells TS
    pageUrls: (urls: Record<number, string> | undefined) => urls,
} satisfies ClientPropConverterMap;

registerClientPropConverters('pagination', paginationPropConverters);

declare module 'fluid-primitives' {
    interface HydrationPropsOverrides {
        pagination: ConverterMachineProps<typeof paginationPropConverters>;
    }
}

const translations = {
    itemLabel: translation(
        ({ page, totalPages }: pagination.ItemLabelDetails) => ({ page, totalPages }),
        ({ page, totalPages }) => (totalPages > 1 && page === totalPages ? 'last' : 'other')
    ),
};

interface PageElement {
    /** The direct child of the list that holds the part, the part itself without a wrapper. */
    unit: Element;
    el: HTMLElement;
}

/** What {@link PaginationProps.loadPage} receives. */
export interface PageLoadDetails {
    /** The page to load. */
    page: number;
    /** The number of items per page. */
    pageSize: number;
    /** The `fetchUrl` of the root. */
    fetchUrl: string;
    /** Aborted once the page changes again, so a response of a page that is no longer current is dropped. Pass it to `fetch()`. */
    signal: AbortSignal;
}

/** The props of {@link Pagination}: the machine's, the URLs the server built and the page loading. */
export type PaginationProps = WithTexts<pagination.Props, typeof translations> & {
    /**
     * The URL of every page, by page number. The server sends it for a root with a `fetchUrl`. It is
     * the default `getPageUrl`.
     */
    pageUrls?: Record<number, string>;
    /** The endpoint of the `fetchUrl` prop of the root. */
    fetchUrl?: string;
    /**
     * Loads and shows the content of a page, after every page change of a root with a `fetchUrl`. An
     * error after its signal aborted is dropped.
     */
    loadPage?: (details: PageLoadDetails) => unknown;
};

function textsOf({ itemLabel, ...texts }: NonNullable<PaginationProps['translations']>) {
    if (typeof itemLabel === 'function') return { ...texts, itemLabel };
    // without a text, such as the `null` of a server, the label is the default of the machine
    if (!itemLabel && itemLabel !== '') return texts;
    return { ...texts, itemLabel: translations.itemLabel(itemLabel) };
}

export class Pagination extends Component<PaginationProps, pagination.Api> {
    static componentName = 'pagination';

    #loading: AbortController | undefined;

    transformProps({ pageUrls, ...given }: PaginationProps): PaginationProps {
        const props = {
            ...given,
            translations: given.translations && textsOf(given.translations),
        };
        const getPageUrl =
            props.getPageUrl ??
            (pageUrls ? ({ page }: { page: number }) => pageUrls[page] : undefined);
        if (!props.fetchUrl) return { ...props, getPageUrl };

        return {
            ...props,
            getPageUrl,
            onPageChange: details => {
                props.onPageChange?.(details);
                this.#loadPage(details);
            },
            // A new page size shows other items on the page, which may also change
            onPageSizeChange: details => {
                props.onPageSizeChange?.(details);
                queueMicrotask(() =>
                    this.#loadPage({ page: this.api.page, pageSize: details.pageSize })
                );
            },
        };
    }

    init(): this {
        super.init();
        const { fetchUrl, loadPage } = this.userProps;
        if (fetchUrl && !loadPage) {
            warn(
                `Pagination "${this.machine.scope.id}" has a fetchUrl but no loadPage, so its pages never load. Render the root with autoMount="{false}" and mount it with a loadPage.`
            );
        }
        if (this.#syncsHistory()) {
            this.optionalPart('root')?.addEventListener('click', this.#keepLinkClick, true);
            window.addEventListener('popstate', this.#showHistoryPage);
        }
        return this;
    }

    destroy() {
        this.#loading?.abort();
        this.optionalPart('root')?.removeEventListener('click', this.#keepLinkClick, true);
        window.removeEventListener('popstate', this.#showHistoryPage);
        super.destroy();
    }

    initMachine(props: pagination.Props): Machine<any> {
        const [machineProps] = pagination.splitProps(props);
        return new Machine(pagination.machine, machineProps);
    }

    initApi() {
        return pagination.connect(this.machine.service, normalizeProps);
    }

    render() {
        const rootEl = this.optionalPart('root');
        if (rootEl) this.spreadProps(rootEl, this.api.getRootProps());

        const triggers: [string, () => Attrs][] = [
            ['firstTrigger', this.api.getFirstTriggerProps],
            ['previousTrigger', this.api.getPreviousTriggerProps],
            ['nextTrigger', this.api.getNextTriggerProps],
            ['lastTrigger', this.api.getLastTriggerProps],
        ];
        for (const [part, getProps] of triggers) {
            this.parts(part).forEach(el => this.spreadProps(el, getProps()));
        }

        const itemTemplateEl = this.optionalPart<HTMLTemplateElement>('itemTemplate');
        if (itemTemplateEl) {
            this.renderPages(itemTemplateEl);
            return;
        }

        // Without templates the server markup is all there is: a page that is not in it stays out.
        this.spreadPropsByValue('item', ({ value }) =>
            this.api.getItemProps({ type: 'page', value: Number(value) })
        );
        this.parts('ellipsis').forEach(el => {
            this.spreadProps(el, this.api.getEllipsisProps({ index: Number(el.dataset.index) }));
        });

        // Links load the page they lead to, buttons rely on the markup having every page they show
        if (this.machine.prop('type') === 'link') return;
        const shown = new Set(this.parts('item').map(el => Number(el.dataset.value)));
        const missing = this.api.pages.find(
            (page): page is { type: 'page'; value: number } =>
                page.type === 'page' && !shown.has(page.value)
        );
        if (missing) {
            warn(
                `Pagination "${this.machine.scope.id}" shows page ${missing.value}, which has no item. Add an itemTemplate and an ellipsisTemplate, so the client renders the pages it shows.`
            );
        }
    }

    #syncsHistory(): boolean {
        return Boolean(this.userProps.fetchUrl && this.machine.prop('type') === 'link');
    }

    #loadPage({ page, pageSize }: pagination.PageChangeDetails) {
        this.#loading?.abort();
        const loading = new AbortController();
        this.#loading = loading;

        // Back and forward set the page of their URL, which then needs no new history entry
        const url = this.#syncsHistory()
            ? this.machine.prop('getPageUrl')?.({ page, pageSize })
            : undefined;
        if (url && !this.#isCurrentUrl(url)) history.pushState(history.state, '', url);

        const { loadPage, fetchUrl } = this.userProps;
        if (!loadPage || !fetchUrl) return;
        Promise.resolve(loadPage({ page, pageSize, fetchUrl, signal: loading.signal })).catch(
            error => {
                if (!loading.signal.aborted) throw error;
            }
        );
    }

    // A click on a link of the pagination changes the page through the machine instead of loading
    // it. A click with a modifier key opens the link elsewhere and leaves this page as it is. Other
    // links in the root, such as those of the list, are left alone.
    #keepLinkClick = (event: MouseEvent) => {
        const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
        const parts = ['item', 'firstTrigger', 'previousTrigger', 'nextTrigger', 'lastTrigger'];
        if (!link || !parts.some(part => this.parts(part).includes(link as HTMLElement))) {
            return;
        }
        if (
            event.button !== 0 ||
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey
        ) {
            event.stopPropagation();
            return;
        }
        event.preventDefault();
    };

    // The page comes from the URL, not from the history state: that also holds after a reload, and
    // for entries of in-page anchors or of other scripts. A URL of no page leaves the page as it is.
    #showHistoryPage = () => {
        const getPageUrl = this.machine.prop('getPageUrl');
        const { pageSize, totalPages } = this.api;
        for (let page = 1; page <= totalPages; page++) {
            const url = getPageUrl?.({ page, pageSize });
            if (url && this.#isCurrentUrl(url)) {
                if (page !== this.api.page) this.api.setPage(page);
                return;
            }
        }
    };

    // The hash is left out: page URLs often jump to the list, and an anchor in the page stays on it
    #isCurrentUrl(url: string): boolean {
        const target = new URL(url, location.href);
        return target.pathname === location.pathname && target.search === location.search;
    }

    // The pages go where the templates are. An item keeps its element while its page is shown, so a
    // clicked item keeps the focus: only new elements and ellipses move.
    private renderPages(itemTemplateEl: HTMLTemplateElement) {
        const listEl = itemTemplateEl.parentElement;
        if (!listEl) return;

        const ellipsisTemplateEl = this.optionalPart<HTMLTemplateElement>('ellipsisTemplate');
        const anchorEl =
            ellipsisTemplateEl?.parentElement === listEl &&
            ellipsisTemplateEl.compareDocumentPosition(itemTemplateEl) &
                Node.DOCUMENT_POSITION_FOLLOWING
                ? ellipsisTemplateEl
                : itemTemplateEl;

        const inList = (part: string) =>
            this.parts(part)
                .filter(el => listEl.contains(el))
                .map(el => ({ unit: this.unitOf(el, listEl), el }));

        const items = new Map(inList('item').map(entry => [Number(entry.el.dataset.value), entry]));
        const ellipses = inList('ellipsis');

        const entries = this.api.pages
            .map((page, index): PageElement | undefined => {
                if (page.type === 'page') {
                    const entry = items.get(page.value) ?? this.cloneItem(page.value);
                    items.delete(page.value);
                    this.spreadProps(entry.el, this.api.getItemProps(page));
                    return entry;
                }

                // Without an ellipsis template, the pages leave out the ellipses
                const entry =
                    ellipses.shift() ??
                    (ellipsisTemplateEl ? this.clone('ellipsisTemplate', 'ellipsis') : undefined);
                if (entry) this.spreadProps(entry.el, this.api.getEllipsisProps({ index }));
                return entry;
            })
            .filter(entry => entry !== undefined);

        [...items.values(), ...ellipses].forEach(({ unit }) => unit.remove());

        const units = entries.map(({ unit }) => unit);
        let cursor: Element | null =
            Array.from(listEl.children).find(child => units.includes(child)) ?? anchorEl;
        for (const unit of units) {
            if (unit === cursor) cursor = cursor.nextElementSibling;
            else if (cursor) cursor.before(unit);
            else listEl.append(unit);
        }
    }

    private cloneItem(page: number): PageElement {
        const entry = this.clone('itemTemplate', 'item', String(page));
        if (entry.el.children.length === 0 && !entry.el.textContent?.trim()) {
            entry.el.textContent = String(page);
        }
        return entry;
    }

    private clone(templatePart: string, part: string, value?: string): PageElement {
        const instance = new Template(this, templatePart, { value });
        return { unit: instance.root, el: instance.part(part) };
    }

    private unitOf(el: Element, listEl: Element): Element {
        let unit = el;
        while (unit.parentElement && unit.parentElement !== listEl) unit = unit.parentElement;
        return unit;
    }
}
