<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Command;

use Jramke\FluidPrimitives\Annotations\ClientArgumentAnnotation;
use Jramke\FluidPrimitives\Annotations\RequiredAtRuntimeArgumentAnnotation;
use Jramke\FluidPrimitives\Component\AbstractComponentCollection;
use Jramke\FluidPrimitives\Utility\ClientPropsContextExtractor;
use Jramke\FluidPrimitives\Utility\ComponentUtility;
use Jramke\FluidPrimitives\Utility\PropsUtility;
use ReflectionMethod;

/**
 * What {@see \Jramke\FluidPrimitives\Service\Component\ComponentHydrationCollector} collects while a component
 * renders, read from its template and its context without rendering it.
 */
final readonly class DeclaredClientProps
{
    /**
     * The client props by name, each with what has its type. One is optional when the client can miss it:
     * `null` is never sent for an `ui:prop`, while a default and a required prop always are.
     *
     * @return array<string, array{type: string|ReflectionMethod, optional: bool, withoutNull: bool}>
     */
    public static function of(AbstractComponentCollection $collection, string $viewHelperName): array
    {
        $props = [];
        foreach ($collection->getComponentDefinition($viewHelperName)->getArgumentDefinitions() as $definition) {
            if (!PropsUtility::hasAnnotation($definition, ClientArgumentAnnotation::class)) {
                continue;
            }
            $isAlwaysSent =
                $definition->isRequired() ||
                $definition->getDefaultValue() !== null ||
                PropsUtility::hasAnnotation($definition, RequiredAtRuntimeArgumentAnnotation::class);
            $props[$definition->getName()] = [
                'type' => $definition->getType(),
                'optional' => !$isAlwaysSent,
                'withoutNull' => true,
            ];
        }

        $contextClass = ComponentUtility::getContextClassNameFromViewHelperName(
            $collection->resolveTemplateName($viewHelperName),
            $collection->getContextNamespaces(),
        );
        // after the props: a getter replaces the prop of the same name, as at runtime
        foreach (ClientPropsContextExtractor::discover($contextClass) as $name => $exposed) {
            $props[$name] = [
                'type' => $exposed['method'],
                'optional' => $exposed['excludeIfNull'],
                'withoutNull' => $exposed['excludeIfNull'],
            ];
        }

        // the collector sends the id of the root, whatever a prop of that name says
        unset($props['id'], $props['ids']);

        return $props;
    }
}
