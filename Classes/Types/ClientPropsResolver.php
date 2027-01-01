<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Types;

use Jramke\FluidPrimitives\Annotations\ClientArgumentAnnotation;
use Jramke\FluidPrimitives\Annotations\RequiredAtRuntimeArgumentAnnotation;
use Jramke\FluidPrimitives\Component\AbstractComponentCollection;
use Jramke\FluidPrimitives\Component\ComponentPrimitivesCollection;
use Jramke\FluidPrimitives\Exception\ConfigurationException;
use Jramke\FluidPrimitives\Service\ComponentCollectionService;
use Jramke\FluidPrimitives\Utility\ClientPropsContextExtractor;
use Jramke\FluidPrimitives\Utility\ComponentNameUtility;
use Jramke\FluidPrimitives\Utility\ComponentUtility;
use TYPO3\CMS\Core\Utility\GeneralUtility;
use TYPO3Fluid\Fluid\Exception as FluidException;

/**
 * The client props of components and their types, read from the templates and contexts without rendering:
 * what {@see \Jramke\FluidPrimitives\Service\Component\ComponentHydrationCollector} collects on a page.
 */
final readonly class ClientPropsResolver
{
    public function __construct(
        private ComponentCollectionService $componentCollectionService,
        private TypeScriptTypes $typeScriptTypes,
    ) {}

    /**
     * The components of a project, by the name `mountAll()` takes. The primitives are not part of it.
     *
     * @return array<string, array<string, array{type: string, optional: bool}>>
     */
    public function resolveAll(): array
    {
        $components = [];
        foreach ($this->componentCollectionService->discoverCollections() as $class) {
            $collection = GeneralUtility::makeInstance($class);
            $namespace =
                $this->componentCollectionService->getViewHelperNamespaceIdentifierByCollectionClassName($class);
            if (
                $namespace === null ||
                !$collection instanceof AbstractComponentCollection ||
                $collection instanceof ComponentPrimitivesCollection
            ) {
                continue;
            }

            // Fluid renders a component of the last collection in the namespace that has it, with client props or not
            $components = [...$components, ...$this->resolveCollection($collection, $namespace)];
        }

        return array_filter($components, static fn(array $props): bool => $props !== []);
    }

    /** @return array<string, array<string, array{type: string, optional: bool}>> */
    public function resolveCollection(AbstractComponentCollection $collection, string $namespace): array
    {
        $components = [];
        foreach ($collection->getAvailableComponents() as $viewHelperName) {
            try {
                if (!$collection->isDeclaredRoot($viewHelperName)) {
                    continue;
                }
                $name = ComponentNameUtility::getComponentBaseNameFromViewHelperName(
                    $viewHelperName,
                    isDeclaredRoot: true,
                );
                $components["{$namespace}:{$name}"] = $this->resolve($collection, $viewHelperName);
            } catch (FluidException $exception) {
                throw new ConfigurationException(
                    "Could not read the template of <{$namespace}:{$viewHelperName}>: {$exception->getMessage()}",
                    1_798_800_001,
                    $exception,
                );
            }
        }

        return $components;
    }

    /** @return array<string, array{type: string, optional: bool}> */
    private function resolve(AbstractComponentCollection $collection, string $viewHelperName): array
    {
        $props = [];
        foreach ($collection->getComponentDefinition($viewHelperName)->getArgumentDefinitions() as $definition) {
            $annotations = array_map(get_class(...), $definition->getAnnotations());
            if (!in_array(ClientArgumentAnnotation::class, $annotations, strict: true)) {
                continue;
            }

            $isAlwaysSent =
                $definition->isRequired() ||
                $definition->getDefaultValue() !== null ||
                in_array(RequiredAtRuntimeArgumentAnnotation::class, $annotations, strict: true);
            // the page leaves a prop out instead of sending `null`
            $props[$definition->getName()] = [
                'type' => $this->typeScriptTypes->typeOf($definition->getType(), withoutNull: true),
                'optional' => !$isAlwaysSent,
            ];
        }

        $contextClass = ComponentUtility::getContextClassNameFromViewHelperName(
            $collection->resolveTemplateName($viewHelperName),
            $collection->getContextNamespaces(),
        );
        foreach (ClientPropsContextExtractor::discover($contextClass) as $name => $getter) {
            $props[$name] = [
                'type' => $this->typeScriptTypes->typeOf($getter['method'], $getter['excludeIfNull']),
                'optional' => $getter['excludeIfNull'],
            ];
        }

        // the page sends the id of the root, whatever a prop of that name says
        unset($props['id'], $props['ids']);

        return $props;
    }
}
