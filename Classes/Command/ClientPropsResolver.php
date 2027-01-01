<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Command;

use Jramke\FluidPrimitives\Annotations\InternalBindingAnnotation;
use Jramke\FluidPrimitives\Component\AbstractComponentCollection;
use Jramke\FluidPrimitives\Component\ComponentPrimitivesCollection;
use Jramke\FluidPrimitives\Exception\ConfigurationException;
use Jramke\FluidPrimitives\Service\ComponentCollectionService;
use Jramke\FluidPrimitives\Utility\ComponentNameUtility;
use Jramke\FluidPrimitives\Utility\PropsUtility;
use ReflectionMethod;
use TYPO3\CMS\Core\Utility\GeneralUtility;
use TYPO3Fluid\Fluid\Exception as FluidException;

/**
 * The TypeScript types of the client props of the components of a project, for {@see ComponentTypesCommand}.
 */
final readonly class ClientPropsResolver
{
    public function __construct(
        private ComponentCollectionService $componentCollectionService,
    ) {}

    /**
     * The props of every component with client props of its own, by the name `mountAll()` takes. A
     * template that only wraps a primitive has none: the class of the primitive types them.
     *
     * @return array<string, array<string, array{type: string, optional: bool}>>
     */
    public function resolveAll(TypeScriptTypes $types): array
    {
        $components = [];
        foreach ($this->componentCollectionService->discoverCollections() as $collectionClass) {
            $collection = GeneralUtility::makeInstance($collectionClass);
            $namespace =
                $this->componentCollectionService->getViewHelperNamespaceIdentifierByCollectionClassName(
                    $collectionClass,
                );
            if (
                $namespace === null ||
                $collection instanceof ComponentPrimitivesCollection ||
                !$collection instanceof AbstractComponentCollection
            ) {
                continue;
            }

            foreach ($collection->getAvailableComponents() as $viewHelperName) {
                $tag = $namespace . ':' . $viewHelperName;
                if (!$this->isRendered($collectionClass, $tag)) {
                    continue;
                }

                try {
                    $props = !$collection->isDeclaredRoot($viewHelperName) ||
                    $this->onlyWraps($collection, $viewHelperName)
                        ? []
                        : $this->resolve($collection, $viewHelperName, $types);
                } catch (FluidException $exception) {
                    throw new ConfigurationException(
                        sprintf('Could not read the template of <%s>: %s', $tag, $exception->getMessage()),
                        1_798_800_001,
                        $exception,
                    );
                }
                if ($props === []) {
                    continue;
                }

                $name = ComponentNameUtility::getComponentBaseNameFromViewHelperName(
                    $viewHelperName,
                    isDeclaredRoot: true,
                );
                $components[$namespace . ':' . $name] = $props;
            }
        }
        ksort($components);

        return $components;
    }

    /**
     * The client props of one component, see {@see DeclaredClientProps}.
     *
     * @return array<string, array{type: string, optional: bool}>
     */
    public function resolve(
        AbstractComponentCollection $collection,
        string $viewHelperName,
        TypeScriptTypes $types,
    ): array {
        return array_map(
            static fn(array $declared): array => [
                'type' => $types->typeOf($declared['type'], $declared['withoutNull']),
                'optional' => $declared['optional'],
            ],
            DeclaredClientProps::of($collection, $viewHelperName),
        );
    }

    /** Whether Fluid renders the component of this collection and not one of another collection in the namespace. */
    private function isRendered(string $collectionClass, string $viewHelperName): bool
    {
        try {
            $collection = $this->componentCollectionService->getCollectionByViewHelperName($viewHelperName);
        } catch (ConfigurationException) {
            // a ViewHelper of the same name
            return false;
        }

        return $collection::class === $collectionClass;
    }

    /** Whether every client prop of the component is one of the primitive it forwards to, and not declared again. */
    private function onlyWraps(AbstractComponentCollection $collection, string $viewHelperName): bool
    {
        $primitiveProps = $this->primitivePropsBehind($collection, $viewHelperName);
        foreach (DeclaredClientProps::of($collection, $viewHelperName) as $name => $declared) {
            if ((string)$declared['type'] !== (string)($primitiveProps[$name]['type'] ?? null)) {
                return false;
            }
        }

        return true;
    }

    /**
     * The client props of the primitive a template forwards to with `ui:useProps as`, also through the
     * wrappers of other collections, or none.
     *
     * @return array<string, array{type: string|ReflectionMethod, optional: bool, withoutNull: bool}>
     */
    private function primitivePropsBehind(AbstractComponentCollection $collection, string $viewHelperName): array
    {
        foreach ($collection->getComponentDefinition($viewHelperName)->getArgumentDefinitions() as $definition) {
            $target = PropsUtility::findAnnotation($definition, InternalBindingAnnotation::class)?->componentName;
            if ($target === null) {
                continue;
            }

            $targetCollection = $this->componentCollectionService->getCollectionByViewHelperName($target);
            if (!$targetCollection instanceof AbstractComponentCollection) {
                continue;
            }

            $targetName = explode(':', $target, limit: 2)[1];

            return $targetCollection instanceof ComponentPrimitivesCollection
                ? DeclaredClientProps::of($targetCollection, $targetName)
                : $this->primitivePropsBehind($targetCollection, $targetName);
        }

        return [];
    }
}
