<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Contexts;

use Jramke\FluidPrimitives\Attributes\ExposeToClient;
use Jramke\FluidPrimitives\Domain\Dto\ListCollectionItem;
use Jramke\FluidPrimitives\Service\TranslatorService;
use Jramke\FluidPrimitives\Traits\HasEmptyValueInputTrait;
use Jramke\FluidPrimitives\Traits\HasListCollectionTrait;
use Jramke\FluidPrimitives\Traits\HasPopupTypeTrait;
use Jramke\FluidPrimitives\Traits\HasTranslationsTrait;
use Jramke\FluidPrimitives\Utility\Typed;

class SelectContext extends AbstractComponentContext
{
    use HasEmptyValueInputTrait;
    use HasListCollectionTrait;
    use HasPopupTypeTrait;
    use HasTranslationsTrait;

    public function __construct(
        private readonly TranslatorService $translator,
    ) {}

    protected function getTranslator(): TranslatorService
    {
        return $this->translator;
    }

    #[ExposeToClient(excludeIfNull: true)]
    /**
     * @return list<string>|null
     */
    public function getDefaultValue(): ?array
    {
        // `defaultValue` is declared `string|string[]`, and a Field sets it on the context unchecked.
        // @mago-expect analysis:mixed-assignment
        $defaultValue = $this->get('defaultValue');
        if (in_array($defaultValue, [null, [], ''], strict: true)) {
            return null;
        }

        if (is_string($defaultValue)) {
            return [$defaultValue];
        }

        return Typed::arrayOrNull($defaultValue);
    }

    /**
     * The items of the collection the default value selects: a value that is not in the collection
     * selects nothing, which is when the placeholder shows (as in Zag).
     *
     * @return list<ListCollectionItem>
     */
    public function getSelectedItems(): array
    {
        return array_values(
            $this->getCollection()?->findMany(array_map(Typed::string(...), $this->getDefaultValue() ?? [])) ?? [],
        );
    }

    #[ExposeToClient]
    /**
     * @return array{clearTriggerLabel: string, itemAnnouncement: array{selected: string, other: string}}
     */
    public function getTranslations(): array
    {
        return $this->translationsWithDefaults([
            'clearTriggerLabel' => 'select.clearTriggerLabel',
            'itemAnnouncement' => [
                'selected' => 'select.itemAnnouncementSelected',
                'other' => 'select.itemAnnouncement',
            ],
        ]);
    }

    /**
     * Get the state of a select item (selected, disabled, highlighted) - or, with no item at all, the same
     * placeholder shape (nothing selected/disabled/highlighted) a stencil-mode caller would otherwise have to
     * hardcode itself. Select has no `ui:template` usage of its own today, but this mirrors
     * ComboboxContext::getItemState() for consistency and in case that changes.
     *
     * @param ListCollectionItem|array|null $item The item to get state for
     * @return object Object with 'selected', 'disabled' and 'highlighted' properties
     */
    public function getItemState(ListCollectionItem|array|null $item): object
    {
        if ($item === null) {
            return (object)['selected' => false, 'disabled' => false, 'highlighted' => false];
        }

        $defaultValue = $this->getDefaultValue() ?? [];
        $rootDisabled = Typed::bool($this->get('disabled'));
        $defaultHighlightedValue = Typed::stringOrNull($this->get('defaultHighlightedValue'));

        // Handle ListCollectionItem objects directly
        if ($item instanceof ListCollectionItem) {
            return (object)[
                'selected' => in_array($item->value, $defaultValue, strict: true),
                'disabled' => $item->disabled ?: ($rootDisabled ?: null),
                'highlighted' => $defaultHighlightedValue === $item->value,
            ];
        }

        // Fallback for raw items
        $collection = $this->getCollection();
        $value = $collection?->getItemValue($item);
        $itemDisabled = $collection?->getItemDisabled($item) ?? false;

        return (object)[
            'selected' => in_array($value, $defaultValue, strict: true),
            'disabled' => $itemDisabled ?: ($rootDisabled ?: null),
            'highlighted' => $defaultHighlightedValue === $value,
        ];
    }
}
