<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Registry;

use Jramke\FluidPrimitives\Exception\HydrationException;
use JsonException;
use TYPO3\CMS\Core\Core\Environment;

/**
 * Builds the JSON of the two `<script type="application/json">` blocks {@see HydrationRegistry} writes to the
 * page: pretty-printed in development, on a single line otherwise. {@see components()} is the hydration data
 * block of vanilla-primitives, which mounts the components and paints them; {@see fluidData()} holds what
 * only Fluid reads, the globals and the nested components of stencils.
 */
final class HydrationScriptBuilder
{
    // HEX flags prevent a string containing "</script>" from breaking out of the <script> block
    // this gets embedded into (see HydrationRegistry::updateAssetCollector()).
    private const int FLAGS =
        JSON_THROW_ON_ERROR |
            JSON_UNESCAPED_SLASHES |
            JSON_UNESCAPED_UNICODE |
            JSON_HEX_TAG |
            JSON_HEX_AMP |
            JSON_HEX_APOS |
            JSON_HEX_QUOT;

    public function isDevelopment(): bool
    {
        try {
            return Environment::getContext()->isDevelopment();
        } catch (\Throwable) {
            // If Environment is not initialized (e.g., in unit tests), assume production
            return false;
        }
    }

    /**
     * The hydration data block of vanilla-primitives, `{"components": {"ui:toggleGroup": {"<id>": entry}}}`:
     * one key per component, its namespace and its path in camelCase, the name the client mounts it under.
     * An entry leaves out `autoMount` when it is `true`, the default.
     *
     * @param array<string, mixed> $registry {@see HydrationRegistry::getAll()}
     */
    public function components(array $registry, bool $development): string
    {
        $components = [];
        // @mago-expect analysis:mixed-assignment
        foreach ($registry as $namespace => $tree) {
            if (is_array($tree)) {
                $this->collectComponents($components, (string)$namespace . ':', $tree);
            }
        }

        return $this->encode(['components' => $this->toMap($components)], $development);
    }

    /**
     * Fluid's own block: the globals (`null` leaves them out, for a block behind the one that carries them) and
     * the nested components of each stencil. `null` when it has neither.
     *
     * @param array<array-key, mixed>|null $globals
     * @param array<array-key, mixed> $nestedComponentsByScope
     */
    public function fluidData(?array $globals, array $nestedComponentsByScope, bool $development): ?string
    {
        $data = [];
        if ($globals !== null) {
            $data['globals'] = $this->toMap($globals);
        }
        if ($nestedComponentsByScope !== []) {
            $data['nestedComponents'] = $nestedComponentsByScope;
        }

        return $data === [] ? null : $this->encode($data, $development);
    }

    /**
     * Walks the levels of one namespace down to its entries: a level whose values are entries (`autoMount`
     * is a boolean there, a level of a component is never one) is a component.
     *
     * @param array<string, mixed> $components
     * @param array<array-key, mixed> $tree
     */
    private function collectComponents(array &$components, string $prefix, array $tree): void
    {
        // @mago-expect analysis:mixed-assignment
        foreach ($tree as $segment => $node) {
            if (!is_array($node)) {
                continue;
            }
            $name = $prefix . $this->camelCase((string)$segment);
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
                        $entries[$id] = $entry;
                    }
                }
                $components[$name] = $entries;
            } else {
                $this->collectComponents($components, $name . '.', $node);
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

    /** @param array<array-key, mixed> $data */
    private function encode(array $data, bool $development): string
    {
        // JSON_THROW_ON_ERROR: never false
        return (string)json_encode($data, $development ? self::FLAGS | JSON_PRETTY_PRINT : self::FLAGS);
    }

    /**
     * A value JSON cannot encode (a string that is not valid UTF-8, an object that refers to itself) would stop the
     * encode of the whole page in {@see build()}, and once stored in the registry, on every later `add()` too.
     * Checking an entry first keeps the failure with its own component and prop.
     *
     * @param array<string, mixed> $entry
     */
    public function assertEncodable(string $namespace, string $componentType, array $entry): void
    {
        try {
            json_encode($entry, JSON_THROW_ON_ERROR);

            return;
        } catch (JsonException $exception) {
            // Entries come from the registry as untyped JSON data.
            // @mago-expect analysis:mixed-assignment
            $props = $entry['props'] ?? null;
            $badProp = null;
            // @mago-expect analysis:mixed-assignment
            foreach (is_array($props) ? $props : [] as $name => $value) {
                try {
                    json_encode($value, JSON_THROW_ON_ERROR);
                } catch (JsonException) {
                    $badProp = $name;
                    break;
                }
            }

            throw new HydrationException(
                sprintf(
                    'The %s of the component "%s:%s" cannot be encoded as JSON for the client (%s).',
                    $badProp === null ? 'hydration data' : sprintf('prop "%s"', $badProp),
                    $namespace,
                    $componentType,
                    $exception->getMessage(),
                ),
                1_788_300_003,
                $exception,
            );
        }
    }

    private function toMap(array $data): array|\stdClass
    {
        // PHP encodes an empty array as [], but every one of these is a map for the client
        return $data === [] ? new \stdClass() : $data;
    }
}
