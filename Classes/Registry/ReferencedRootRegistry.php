<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Registry;

/**
 * Which root components had at least one `ui:part`/`ui:template` rendered for them this request -
 * {@see \Jramke\FluidPrimitives\Service\Component\ComponentHydrationCollector} only registers a
 * root for hydration when it was referenced (or explicitly exposed). Static rather than a
 * container-backed singleton like its sibling registries: it's written from `PartViewHelper`, which
 * is exercised without a DI container.
 */
final class ReferencedRootRegistry
{
    /** @var array<string, true> */
    private static array $referenced = [];

    public static function mark(string $baseName, string $rootId): void
    {
        self::$referenced[$baseName . ':' . $rootId] = true;
    }

    public static function isReferenced(string $baseName, string $rootId): bool
    {
        return self::$referenced[$baseName . ':' . $rootId] ?? false;
    }

    public static function clear(): void
    {
        self::$referenced = [];
    }
}
