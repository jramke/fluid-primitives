<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Registry;

/**
 * Turns the tree of {@see HydrationRegistry} (namespace, then one level per segment of a component's path) into the
 * flat `components` of the hydration data block of html-primitives, keyed by the name the client mounts them under.
 */
final class HydrationTree
{
    /**
     * The entries of the registry by the name the client mounts them under, `ui:toggleGroup`, each with the
     * `items` recorded for it.
     *
     * @param array<array-key, mixed> $registry
     * @return array<string, mixed>
     */
    public function flatten(array $registry, HydrationItems $items): array
    {
        $components = [];
        // @mago-expect analysis:mixed-assignment
        foreach ($registry as $namespace => $tree) {
            if (is_array($tree)) {
                $this->collectComponents($components, (string)$namespace . ':', '', $tree, $items);
            }
        }

        return $components;
    }

    /**
     * Walks the levels of one namespace down to its entries: a level whose values are entries (`autoMount`
     * is a boolean there, a level of a component is never one) is a component.
     *
     * @param array<string, mixed> $components
     * @param array<array-key, mixed> $tree
     */
    private function collectComponents(
        array &$components,
        string $prefix,
        string $path,
        array $tree,
        HydrationItems $items,
    ): void {
        // @mago-expect analysis:mixed-assignment
        foreach ($tree as $segment => $node) {
            if (!is_array($node)) {
                continue;
            }
            $name = $prefix . $this->camelCase((string)$segment);
            // the component type as the registry and `ui:part` know it: `molecules.checkbox-group`
            $type = $path . (string)$segment;
            // @mago-expect analysis:mixed-assignment
            $first = reset($node);
            if (is_array($first) && is_bool($first['autoMount'] ?? null)) {
                $entries = [];
                // @mago-expect analysis:mixed-assignment
                foreach ($node as $id => $entry) {
                    if (is_array($entry)) {
                        if (($entry['autoMount'] ?? false) === true) {
                            unset($entry['autoMount']);
                        }
                        $ownItems = $items->of($type, (string)$id);
                        $entries[$id] = $ownItems === [] ? $entry : [...$entry, 'items' => $ownItems];
                    }
                }
                $components[$name] = $entries;
            } else {
                $this->collectComponents($components, $name . '.', $type . '.', $node, $items);
            }
        }
    }

    // the kebab-case segment of a component's path as its client name has it: `toggle-group` is `toggleGroup`
    private function camelCase(string $segment): string
    {
        return (string)preg_replace_callback(
            '/-([a-z0-9])/',
            static fn(array $m): string => strtoupper($m[1]),
            $segment,
        );
    }
}
