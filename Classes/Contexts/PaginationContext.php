<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Contexts;

use Jramke\FluidPrimitives\Attributes\ExposeToClient;
use Jramke\FluidPrimitives\Domain\Dto\TagAttributes;
use Jramke\FluidPrimitives\Enum\PaginationType;
use Jramke\FluidPrimitives\Pagination\UrlAwarePaginator;
use Jramke\FluidPrimitives\Service\TranslatorService;
use Jramke\FluidPrimitives\Traits\HasTranslationsTrait;
use Jramke\FluidPrimitives\Utility\PaginationRange;
use Jramke\FluidPrimitives\Utility\Typed;
use TYPO3\CMS\Core\Pagination\PaginatorInterface;

// A context with a getter per value the parts read
// @mago-expect lint:too-many-methods
// @mago-expect lint:cyclomatic-complexity
class PaginationContext extends AbstractComponentContext
{
    use HasTranslationsTrait;

    private const int DEFAULT_PAGE_SIZE = 10;

    public function __construct(
        private readonly TranslatorService $translator,
    ) {}

    protected function getTranslator(): TranslatorService
    {
        return $this->translator;
    }

    /**
     * @return array{rootLabel: string, firstTriggerLabel: string, previousTriggerLabel: string, nextTriggerLabel: string, lastTriggerLabel: string, itemLabel: string|array{other: string, last?: string}}
     */
    #[ExposeToClient]
    public function getTranslations(): array
    {
        // translationsWithDefaults() merges user overrides, so it can't be typed more precisely than array.
        // @mago-expect analysis:invalid-return-statement
        return $this->translationsWithDefaults([
            'rootLabel' => 'pagination.rootLabel',
            'firstTriggerLabel' => 'pagination.firstTriggerLabel',
            'previousTriggerLabel' => 'pagination.previousTriggerLabel',
            'nextTriggerLabel' => 'pagination.nextTriggerLabel',
            'lastTriggerLabel' => 'pagination.lastTriggerLabel',
            'itemLabel' => 'pagination.itemLabel',
        ]);
    }

    /**
     * A paginator has no public total, so with one the count is the number of pages times the page
     * size: the machine needs it only for the number of pages.
     */
    #[ExposeToClient]
    public function getCount(): int
    {
        $paginator = $this->getPaginator();
        if ($paginator instanceof PaginatorInterface) {
            return $paginator->getNumberOfPages() * $this->getPageSize();
        }

        return max(0, Typed::intOrNull($this->get('count')) ?? 0);
    }

    #[ExposeToClient(name: 'defaultPage')]
    public function getPage(): int
    {
        return $this->getPaginator()?->getCurrentPageNumber() ?? max(
            1,
            Typed::intOrNull($this->get('defaultPage')) ?? 1,
        );
    }

    public function getPageSize(): int
    {
        return max(1, Typed::intOrNull($this->get('defaultPageSize')) ?? self::DEFAULT_PAGE_SIZE);
    }

    public function getTotalPages(): int
    {
        return (int)ceil($this->getCount() / $this->getPageSize());
    }

    /**
     * The URL of every page, from the `pageUrls` prop or a {@see UrlAwarePaginator}, for a root with a
     * `fetchUrl`: the client pushes them to the history and renders them into new links. Pages that
     * reload with every click need them only in the HTML.
     *
     * @return array<int, string>|null By page
     */
    #[ExposeToClient(excludeIfNull: true)]
    public function getPageUrls(): ?array
    {
        if (!$this->isLink() || (Typed::stringOrNull($this->get('fetchUrl')) ?? '') === '') {
            return null;
        }

        // ponytail: one URL per page on an uncached render; send a window of pages instead if lists
        // with thousands of pages need it (a URL pattern would break with the cHash)
        $pageUrls = [];
        foreach (range(1, max(1, $this->getTotalPages())) as $page) {
            $url = $this->getPageUrl($page);
            if ($url !== null) {
                $pageUrls[$page] = $url;
            }
        }

        return $pageUrls;
    }

    #[ExposeToClient]
    public function getType(): PaginationType
    {
        return $this->isLink() ? PaginationType::Link : PaginationType::Button;
    }

    public function isLink(): bool
    {
        return $this->getPaginator() instanceof UrlAwarePaginator || $this->getPageUrlsProp() !== null;
    }

    /**
     * The entries the pagination shows between its triggers, the same list the machine computes.
     *
     * @return list<object{type: 'page'|'ellipsis', value: int|null, index: int}>
     */
    public function getPages(): array
    {
        $pages = PaginationRange::compute(
            $this->getPage(),
            $this->getTotalPages(),
            max(0, Typed::intOrNull($this->get('siblingCount')) ?? 1),
            max(0, Typed::intOrNull($this->get('boundaryCount')) ?? 1),
        );

        $entries = [];
        foreach ($pages as $index => $page) {
            $entries[] = (object)[
                'type' => $page === null ? 'ellipsis' : 'page',
                'value' => $page,
                'index' => $index,
            ];
        }

        return $entries;
    }

    /**
     * @param array{value: int|string} $item
     * @return object{current: bool, label: string, url: string|null}
     */
    public function getItemState(array $item): object
    {
        $value = (int)$item['value'];
        $totalPages = $this->getTotalPages();

        return (object)[
            'current' => $value === $this->getPage(),
            'label' => str_replace(
                ['%page%', '%totalPages%'],
                [(string)$value, (string)$totalPages],
                $this->translationOfCase(
                    $this->getTranslations()['itemLabel'],
                    $totalPages > 1 && $value === $totalPages ? 'last' : 'other',
                ),
            ),
            'url' => $this->getPageUrl($value),
        ];
    }

    /**
     * Mirrors the trigger props of the machine: a trigger links to its page only while it can move
     * there, a disabled link trigger has no `href`.
     *
     * @param 'first'|'previous'|'next'|'last' $trigger
     * @return object{disabled: bool, url: string|null}
     */
    public function getTriggerState(string $trigger): object
    {
        $page = $this->getPage();
        $totalPages = $this->getTotalPages();
        $isFirstPage = $page === 1;
        $isLastPage = $page >= $totalPages;

        [$disabled, $target] = match ($trigger) {
            'first' => [$isFirstPage, 1],
            'previous' => [$isFirstPage, $page - 1],
            'next' => [$isLastPage, $page + 1],
            'last' => [$isLastPage, $totalPages],
        };

        return (object)[
            'disabled' => $disabled,
            'url' => $disabled ? null : $this->getPageUrl($target),
        ];
    }

    public function getPageUrl(int $page): ?string
    {
        if ($page < 1 || $page > $this->getTotalPages()) {
            return null;
        }

        $paginator = $this->getPaginator();
        $url = $paginator instanceof UrlAwarePaginator
            ? $paginator->getPageUrl($page)
            : Typed::stringOrNull($this->getPageUrlsProp()[$page] ?? null);

        // A script URL is left out, as in every other attribute the library renders
        return $url === null || $url === '' || TagAttributes::isScriptUrl('href', $url) ? null : $url;
    }

    /**
     * The props passed next to a `paginator` that it overrides: it sets the page and the number of pages, and a
     * {@see UrlAwarePaginator} the URLs.
     *
     * @return list<string>
     */
    public function getPropsOverriddenByPaginator(): array
    {
        $paginator = $this->getPaginator();
        if (!$paginator instanceof PaginatorInterface) {
            return [];
        }

        $overridden = $paginator instanceof UrlAwarePaginator
            ? ['count', 'defaultPage', 'pageUrls']
            : ['count', 'defaultPage'];

        return array_values(array_filter($overridden, fn(string $prop): bool => $this->get($prop) !== null));
    }

    /**
     * The `pageUrls` prop is keyed by page number: a list from 0 would link every page to the next one.
     */
    public function isPageUrlsKeyedByPage(): bool
    {
        foreach (array_keys($this->getPageUrlsProp() ?? []) as $key) {
            if ($key < 1) {
                return false;
            }
        }

        return true;
    }

    /**
     * @return array<int, string>|null
     */
    private function getPageUrlsProp(): ?array
    {
        // A Fluid array of the template carries no type
        // @mago-expect analysis:less-specific-return-statement
        return Typed::arrayOrNull($this->get('pageUrls')) ?: null;
    }

    private function getPaginator(): ?PaginatorInterface
    {
        // @mago-expect analysis:mixed-assignment
        $paginator = $this->get('paginator');

        return $paginator instanceof PaginatorInterface ? $paginator : null;
    }
}
