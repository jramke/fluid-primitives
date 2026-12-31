<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Contexts;

use Jramke\FluidPrimitives\Attributes\ExposeToClient;
use Jramke\FluidPrimitives\Service\TranslatorService;
use Jramke\FluidPrimitives\Traits\HasIndicatorStateTrait;
use Jramke\FluidPrimitives\Traits\HasTranslationsTrait;
use Jramke\FluidPrimitives\Utility\Typed;

class PasswordInputContext extends AbstractComponentContext
{
    use HasIndicatorStateTrait;
    use HasTranslationsTrait;

    public function __construct(
        private readonly TranslatorService $translator,
    ) {}

    protected function getTranslator(): TranslatorService
    {
        return $this->translator;
    }

    public function getState(): string
    {
        return Typed::bool($this->get('defaultVisible')) ? 'visible' : 'hidden';
    }

    /**
     * @return array{visibilityTrigger: array{hidden: string, visible: string}}
     */
    #[ExposeToClient]
    public function getTranslations(): array
    {
        // translationsWithDefaults() merges user overrides, so it can't be typed more precisely than array.
        // @mago-expect analysis:invalid-return-statement
        return $this->translationsWithDefaults([
            'visibilityTrigger' => [
                'hidden' => 'passwordInput.visibilityTriggerLabelHidden',
                'visible' => 'passwordInput.visibilityTriggerLabelVisible',
            ],
        ]);
    }

    public function getVisibilityTriggerLabel(): string
    {
        return $this->translationOfCase($this->getTranslations()['visibilityTrigger'], $this->getState());
    }
}
