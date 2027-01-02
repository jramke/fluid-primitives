<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Service\Component;

use Jramke\FluidPrimitives\Contexts\AbstractComponentContext;
use Jramke\FluidPrimitives\Contexts\ComponentContextInterface;
use Jramke\FluidPrimitives\Contexts\FieldContext;
use Jramke\FluidPrimitives\Utility\ComponentNameUtility;
use Jramke\FluidPrimitives\Utility\FieldIdMapping;
use TYPO3Fluid\Fluid\View\TemplateView;

/**
 * If the component supports field (per `Constants::COMPONENTS_THAT_SUPPORT_FIELD`) and there is a
 * field context available, merges the field context's variables into the current component's
 * arguments, view, and context.
 */
final readonly class FieldContextVariableMerger
{
    // What the Field keeps deciding on the client: the props a control takes from it there.
    private const array CLIENT_STATE = ['name', 'disabled', 'readOnly', 'required', 'invalid'];

    /**
     * @param array<string, ComponentContextInterface> $otherComponentContexts
     * @param array<string, mixed> $arguments
     * @return list<string> the state props the Field decides, {@see \Jramke\FluidPrimitives\Domain\Dto\HydrationEntry::$inherited}
     */
    public function apply(
        array $otherComponentContexts,
        string $baseName,
        TemplateView $view,
        array &$arguments,
        ?AbstractComponentContext $ctx,
    ): array {
        $fieldContext = $otherComponentContexts['field'] ?? null;
        if (!$fieldContext instanceof FieldContext) {
            return [];
        }

        if ($this->takesFieldStateFromAncestor($baseName, $otherComponentContexts)) {
            return [];
        }

        $fieldVariables = $fieldContext->getChildVariables();
        $inherited = [];

        // Each key holds a different, genuinely heterogeneous type (name: ?string, disabled: ?bool,
        // ids: array, ...) - stays mixed all the way through, matching getVariableProvider()->add()/
        // AbstractComponentContext::set()'s own mixed acceptance below.
        // @mago-expect analysis:mixed-assignment
        foreach ($fieldVariables as $varName => $varValue) {
            // `false` of the control itself is no decision against the Field
            $decides = $varValue !== null || ($arguments[$varName] ?? null) === false;
            if ($decides && in_array($varName, self::CLIENT_STATE, strict: true)) {
                $inherited[] = $varName;
            }
            if ($varValue === null) {
                continue;
            }

            if ($varName === 'ids' && is_array($varValue)) {
                $varValue = $this->remapFieldIds($baseName, (array)($arguments['ids'] ?? []), $varValue);
            }

            $view->getRenderingContext()->getVariableProvider()->add($varName, $varValue);
            $arguments[$varName] = $varValue;
            if ($ctx instanceof AbstractComponentContext) {
                $ctx->set($varName, $varValue);
            }
        }

        return $inherited;
    }

    /**
     * Merges the Field's generic ("label"/"control") generated ids with whatever ids the component
     * itself was given, then maps the generic keys to the component's own part names - e.g. "control"
     * becomes "hiddenInput" for a Switch (per `FieldIdMapping::FIELD_ID_PARTS`) - so the Field's
     * `<label for="...">` (built from its own "control" id) actually reaches the component's real
     * native input.
     */
    private function remapFieldIds(string $baseName, array $userIds, array $fieldIds): array
    {
        $ids = array_merge($userIds, $fieldIds);

        $updatedIds = $ids;
        // Checked with is_string() rather than Typed::string() below - the latter would also accept
        // and coerce numeric scalars, which isn't a valid id value here.
        // @mago-expect analysis:mixed-assignment
        foreach ($ids as $fieldIdKey => $fieldIdValue) {
            if (!is_string($fieldIdKey) || !is_string($fieldIdValue)) {
                continue;
            }

            $overrideFieldIdKey = FieldIdMapping::getOverrideFieldIdKey($baseName, $fieldIdKey);
            if ($overrideFieldIdKey === null) {
                $updatedIds[$fieldIdKey] = $fieldIdValue;
                continue;
            }

            unset($updatedIds[$fieldIdKey]);
            $updatedIds[$overrideFieldIdKey] = $fieldIdValue;
        }

        return $updatedIds;
    }

    /**
     * Whether the component sits inside an ancestor that provides its field state instead of the
     * Field (e.g. a Checkbox nested in a CheckboxGroup).
     *
     * @param array<string, ComponentContextInterface> $otherComponentContexts
     */
    private function takesFieldStateFromAncestor(string $baseName, array $otherComponentContexts): bool
    {
        foreach (FieldIdMapping::getAncestorsProvidingFieldState($baseName) as $ancestorBaseName) {
            // $otherComponentContexts is keyed by ContextService's camelCase context key;
            // $ancestorBaseName comes from FieldIdMapping's kebab-case map.
            $ancestorContextKey = ComponentNameUtility::lowerCaseDashedToCamelCase($ancestorBaseName);
            if (($otherComponentContexts[$ancestorContextKey] ?? null) !== null) {
                return true;
            }
        }

        return false;
    }
}
