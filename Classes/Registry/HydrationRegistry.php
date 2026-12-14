<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Registry;

use Jramke\FluidPrimitives\Contexts\GlobalContextInterface;
use Jramke\FluidPrimitives\Domain\Dto\HydrationEntry;
use Jramke\FluidPrimitives\Utility\ClientPropsContextExtractor;
use Jramke\FluidPrimitives\Utility\EnumUtility;
use Psr\Http\Message\ServerRequestInterface;
use TYPO3\CMS\Core\Page\AssetCollector;
use TYPO3\CMS\Core\Utility\GeneralUtility;
use TYPO3Fluid\Fluid\Core\Rendering\RenderingContextInterface;

// The globals accessors and their request handling are one concern of this per-request singleton.
class HydrationRegistry
{
    private const string SCRIPT_ID = 'vanilla-primitives-data';
    private const string FLUID_SCRIPT_ID = 'fluid-primitives-data';
    private const string PAINT_SCRIPT_ID = 'vanilla-primitives-paint';

    /** @var array<string, mixed> */
    private array $registry = [];
    private static ?self $instance = null;
    private array $globals = [];
    private bool $globalsResolved = false;
    private bool $globalsRequested = false;
    private ?string $scriptId = null;

    public function __construct(
        private readonly AssetCollector $assetCollector,
        private readonly GlobalContextInterface $globalContext,
        private readonly HydrationScriptBuilder $scriptBuilder = new HydrationScriptBuilder(),
        private readonly NestedComponentRegistry $nestedComponentRegistry = new NestedComponentRegistry(),
        private readonly PaintScriptBuilder $paintScriptBuilder = new PaintScriptBuilder(),
        private readonly HydrationItems $items = new HydrationItems(),
    ) {}

    public static function getInstance(): self
    {
        if (!self::$instance instanceof \Jramke\FluidPrimitives\Registry\HydrationRegistry) {
            $container = GeneralUtility::getContainer();
            /** @var self $instance */
            $instance = $container->get(self::class);
            self::$instance = $instance;
        }
        return self::$instance;
    }

    /**
     * `$namespace` is the Fluid namespace identifier (e.g. "ui"/"primitives") the collection that
     * rendered this component is registered under - see
     * {@see \Jramke\FluidPrimitives\Domain\Dto\ComponentIdentity::$namespaceIdentifier}. Two
     * collections can legitimately register a same-named `$componentType` (e.g. a styled `ui`
     * wrapper around a `primitives` component it doesn't expose every prop of) - nesting by
     * namespace first keeps those genuinely separate instead of one silently overwriting the other.
     *
     * `$componentType` (see {@see \Jramke\FluidPrimitives\Utility\ComponentNameUtility::getComponentBaseNameFromViewHelperName()})
     * can itself be a dot-joined path (e.g. "molecules.checkboxGroup") - each segment becomes its
     * own nested level here, mirroring the client's own `getHydrationData()` walk, so a tiered or
     * otherwise multi-segment identity gets its own distinct branch of the tree rather than
     * colliding with an unrelated component sharing only its first segment.
     */
    public function add(string $namespace, string $componentType, HydrationEntry $entry): void
    {
        /** @var array<string, mixed> $normalizedProps */
        $normalizedProps = EnumUtility::normalize($entry->toArray());
        $this->scriptBuilder->assertEncodable($namespace, $componentType, $normalizedProps);

        $segments = explode('.', $componentType);
        $lastSegment = array_pop($segments);

        $this->registry[$namespace] ??= [];
        /** @var array<string, mixed> $bucket */
        $bucket = &$this->registry[$namespace];
        foreach ($segments as $segment) {
            $bucket[$segment] ??= [];
            /** @var array<string, mixed> $bucket */
            $bucket = &$bucket[$segment];
        }

        $bucket[$lastSegment] ??= [];
        /** @var array<string, array<string, mixed>> $leaf */
        $leaf = &$bucket[$lastSegment];
        $leaf[$entry->id] = $normalizedProps;

        // Update the asset collector whenever data changes
        $this->updateAssetCollector();
    }

    /**
     * Records the arguments of one item of a root other than its value, e.g. `['disabled' => true]`, which
     * the client passes to Zag with it: written as the `items` of the root's entry, by value.
     *
     * @param array<string, mixed> $arguments
     */
    public function addItem(string $componentType, string $rootId, string $value, array $arguments): void
    {
        $this->items->add($componentType, $rootId, $value, $arguments);

        // also for a part that renders after its root was added, such as a detached trigger
        $this->updateAssetCollector();
    }

    public function get(string $namespace, string $componentType, string $id): ?array
    {
        /** @var array<string, mixed>|null $bucket */
        $bucket = $this->registry[$namespace] ?? null;
        foreach (explode('.', $componentType) as $segment) {
            if (!is_array($bucket)) {
                return null;
            }
            /** @var array<string, mixed>|null $bucket */
            $bucket = $bucket[$segment] ?? null;
        }

        if (!is_array($bucket)) {
            return null;
        }

        // Not actually redundant - the assignment is what the @var narrows; inlining it into the
        // return statement would lose that annotation and bring back the mixed-return-statement error.
        // @mago-expect lint:inline-variable-return
        /** @var array<string, mixed>|null $props */
        $props = $bucket[$id] ?? null;
        return $props;
    }

    /**
     * @return array<string, mixed>
     */
    public function getAll(): array
    {
        return $this->registry;
    }

    /**
     * Makes the hydration data block carry the globals even when no component hydrates on this page, because
     * a template read one: the client then finds them with `getGlobal()`. Called by the first
     * `getGlobals()` of a component context per request.
     */
    public function requestGlobals(): void
    {
        $this->globalsRequested = true;
        $this->updateAssetCollector();
    }

    /**
     * Gives the global context the request of the render that registers a component, before its values
     * are read. The first request wins, see {@see GlobalContextInterface::initialize()}.
     */
    public function initializeGlobals(RenderingContextInterface $renderingContext): void
    {
        if (!$renderingContext->hasAttribute(ServerRequestInterface::class)) {
            return;
        }

        $this->globalContext->initialize($renderingContext->getAttribute(ServerRequestInterface::class));
    }

    public function getGlobals(): array
    {
        $this->resolveGlobals();
        return $this->globals;
    }

    public function clear(): void
    {
        $this->registry = [];
        $this->items->clear();
        $this->globals = [];
        $this->globalsResolved = false;
        $this->globalsRequested = false;
    }

    private function updateAssetCollector(): void
    {
        if ($this->registry === [] && !$this->globalsRequested) {
            return;
        }

        // A page from the page cache restores the block of its cached content into the AssetCollector, while this
        // registry only holds the uncached content (USER_INT) rendered in this request. Its block gets an
        // identifier of its own, so it adds to that block instead of replacing it. The client reads both.
        $this->scriptId ??= $this->scriptBuilder->unusedId($this->assetCollector, self::SCRIPT_ID);

        // Only the first block of the page carries the globals. Behind a block restored from the page cache, which
        // has them, a block is written for components only.
        $withGlobals = $this->scriptId === self::SCRIPT_ID;
        if ($this->registry === [] && !$withGlobals) {
            return;
        }

        $development = $this->scriptBuilder->isDevelopment();
        $suffix = substr($this->scriptId, strlen(self::SCRIPT_ID));

        // Data blocks: the browser does not run them, so a Content-Security-Policy needs no nonce or hash for them.
        // vanilla-primitives finds its block by `data-vanilla-primitives`, Fluid its own by `data-fluid-primitives`.
        if ($this->registry !== []) {
            $components = (new HydrationTree())->flatten($this->registry, $this->items);
            $this->assetCollector->addInlineJavaScript(
                $this->scriptId,
                $this->scriptBuilder->encodeComponents($components, $development),
                ['type' => 'application/json', 'data-vanilla-primitives' => $this->scriptId],
                ['priority' => true],
            );

            // The first state of the components while the page parses, after their data: in the head, so it
            // watches the body arrive. A script that runs, so it carries the nonce of the Content-Security-Policy.
            $paint = $this->paintScriptBuilder->build(array_keys($components));
            if ($paint !== '') {
                $this->assetCollector->addInlineJavaScript(
                    self::PAINT_SCRIPT_ID . $suffix,
                    $paint,
                    [],
                    ['priority' => true, 'useNonce' => true],
                );
            }
        }

        $fluidData = $this->scriptBuilder->fluidData(
            $withGlobals ? $this->getGlobals() : null,
            $this->nestedComponentRegistry->getNestedComponentsByScope(),
            $development,
        );
        if ($fluidData !== null) {
            $this->assetCollector->addInlineJavaScript(
                self::FLUID_SCRIPT_ID . $suffix,
                $fluidData,
                ['type' => 'application/json', 'data-fluid-primitives' => self::FLUID_SCRIPT_ID . $suffix],
                ['priority' => true],
            );
        }
    }

    private function resolveGlobals(): void
    {
        if ($this->globalsResolved) {
            return;
        }

        $this->globalsResolved = true;

        $request = $this->getRequest();
        if ($request instanceof ServerRequestInterface) {
            $this->globalContext->initialize($request);
        }

        $this->globals = ClientPropsContextExtractor::extract($this->globalContext);
    }

    private function getRequest(): ?ServerRequestInterface
    {
        // This registry is a hard singleton with no request-scoped construction path (see
        // getInstance()), so it has no other way to reach the current request than TYPO3's own
        // global - there is no DI-injectable alternative available here. Narrowed immediately below
        // via instanceof.
        // @mago-expect lint:no-global
        // @mago-expect analysis:mixed-assignment
        $request = $GLOBALS['TYPO3_REQUEST'] ?? null;

        return $request instanceof ServerRequestInterface ? $request : null;
    }
}
