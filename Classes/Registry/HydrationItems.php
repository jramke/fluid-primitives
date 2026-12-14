<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Registry;

use Jramke\FluidPrimitives\Utility\EnumUtility;

/**
 * The arguments of the items of each root other than their value, as `ui:ref(item: …)` records them, e.g.
 * `['disabled' => true]`: the client passes them to Zag with the item, the paint step reads them. They are
 * recorded while the parts render, so also before the root's entry exists, and written as its `items`.
 */
final class HydrationItems
{
    /** @var array<string, array<string, array<string, array<string, mixed>>>> by component type, root id and value */
    private array $items = [];

    /** @param array<string, mixed> $arguments */
    public function add(string $componentType, string $rootId, string $value, array $arguments): void
    {
        // null and false are what an argument left out means: no bytes for them
        $arguments = array_filter(
            $arguments,
            static fn(mixed $argument): bool => $argument !== null && $argument !== false,
        );
        /** @var array<string, mixed> $normalized */
        $normalized = EnumUtility::normalize($arguments);
        $this->items[$componentType][$rootId][$value] = [
            ...($this->items[$componentType][$rootId][$value] ?? []),
            ...$normalized,
        ];
    }

    /**
     * The items of one root, by value: only those with an argument.
     *
     * @return array<string, array<string, mixed>>
     */
    public function of(string $componentType, string $rootId): array
    {
        return array_filter($this->items[$componentType][$rootId] ?? []);
    }

    public function clear(): void
    {
        $this->items = [];
    }
}
