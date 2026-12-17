<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Service;

use Jramke\FluidPrimitives\Contexts\ComponentContextInterface;
use Jramke\FluidPrimitives\Exception\MissingContextException;
use Jramke\FluidPrimitives\Utility\Typed;
use TYPO3Fluid\Fluid\Core\Rendering\RenderingContextInterface;

/**
 * Service for managing component contexts in a stack-based approach.
 *
 * This allows nested components of the same type (e.g., nested dialogs)
 * to each have their own context without overwriting each other.
 * When a nested component finishes rendering, its context is popped
 * from the stack, restoring the parent's context.
 */
class ContextService
{
    /**
     * Get the current (topmost) context for a component type.
     */
    public static function getFromRenderingContext(
        RenderingContextInterface $renderingContext,
        string $name,
    ): ?ComponentContextInterface {
        $variableContainer = $renderingContext->getViewHelperVariableContainer();
        $stack = Typed::arrayOrNull($variableContainer->get(self::class, $name));

        if ($stack === null || $stack === []) {
            return null;
        }

        // Return the topmost context (last element in the stack); genuinely mixed since the stack's
        // element type isn't enforced anywhere else in this untyped Fluid variable container.
        // @mago-expect analysis:mixed-assignment
        $context = end($stack);
        return $context instanceof ComponentContextInterface ? $context : null;
    }

    /**
     * Same as {@see getFromRenderingContext}, but throws when no context is currently active for
     * `$name` - for ViewHelpers (`ui:part`'s `context` argument, `ui:template`'s `context` argument)
     * that explicitly target a named ancestor component rather than relying on whichever one is
     * ambiently active, and need a clear error when that ancestor isn't actually there.
     */
    public static function requireFromRenderingContext(
        RenderingContextInterface $renderingContext,
        string $name,
        string $viewHelperTag,
    ): ComponentContextInterface {
        $context = self::getFromRenderingContext($renderingContext, $name);

        if (!$context instanceof ComponentContextInterface) {
            throw new MissingContextException(
                $viewHelperTag .
                ' could not find an active "' .
                $name .
                '" component to attach to. Make sure it is used inside a <ui:' .
                $name .
                '.root> (or similar).',
                1_767_900_100,
            );
        }

        return $context;
    }

    /**
     * Get all component contexts (returns the topmost context for each component type).
     *
     * @return array<string, ComponentContextInterface>
     */
    public static function getAllFromRenderingContext(RenderingContextInterface $renderingContext): array
    {
        $variableContainer = $renderingContext->getViewHelperVariableContainer();
        $allStacks = $variableContainer->getAll(self::class);

        $result = [];
        foreach (array_map(Typed::arrayOrNull(...), $allStacks) as $name => $stack) {
            if (!is_string($name) || $stack === null || $stack === []) {
                continue;
            }

            // @mago-expect analysis:mixed-assignment
            $context = end($stack);
            if ($context instanceof ComponentContextInterface) {
                $result[$name] = $context;
            }
        }

        return $result;
    }

    /**
     * Push a context onto the stack for a component type.
     */
    public static function addToRenderingContext(
        RenderingContextInterface $renderingContext,
        string $name,
        ComponentContextInterface $context,
    ): void {
        $variableContainer = $renderingContext->getViewHelperVariableContainer();
        $stack = Typed::arrayOrNull($variableContainer->get(self::class, $name)) ?? [];

        // Push the new context onto the stack
        $stack[] = $context;
        $variableContainer->addOrUpdate(self::class, $name, $stack);
    }

    /**
     * @param RenderingContextInterface $renderingContext
     * @param array<string, ComponentContextInterface> $contexts
     */
    public static function addAllToRenderingContext(RenderingContextInterface $renderingContext, array $contexts): void
    {
        foreach ($contexts as $name => $context) {
            self::addToRenderingContext($renderingContext, $name, $context);
        }
    }

    /**
     * Runs `$render` with `$context` on top of the stack for `$name`, and pops it again afterwards.
     *
     * @template T
     * @param \Closure(): T $render
     * @return T
     */
    public static function withContext(
        RenderingContextInterface $renderingContext,
        string $name,
        ComponentContextInterface $context,
        \Closure $render,
    ): mixed {
        self::addToRenderingContext($renderingContext, $name, $context);
        try {
            return $render();
        } finally {
            self::removeFromRenderingContext($renderingContext, $name);
        }
    }

    /**
     * Pop the topmost context from the stack for a component type.
     * This restores the parent's context if there was one.
     */
    public static function removeFromRenderingContext(RenderingContextInterface $renderingContext, string $name): void
    {
        $variableContainer = $renderingContext->getViewHelperVariableContainer();

        if (!$variableContainer->exists(self::class, $name)) {
            return;
        }

        $stack = Typed::arrayOrNull($variableContainer->get(self::class, $name));

        if ($stack === null || $stack === []) {
            $variableContainer->remove(self::class, $name);
            return;
        }

        // Pop the topmost context
        array_pop($stack);

        if ($stack === []) {
            // No more contexts, remove the key entirely
            $variableContainer->remove(self::class, $name);
            return;
        }

        // Update with remaining stack
        $variableContainer->addOrUpdate(self::class, $name, $stack);
    }
}
