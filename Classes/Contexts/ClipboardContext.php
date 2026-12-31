<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Contexts;

use Jramke\FluidPrimitives\Attributes\ExposeToClient;
use Jramke\FluidPrimitives\Service\TranslatorService;
use Jramke\FluidPrimitives\Traits\HasTranslationsTrait;

class ClipboardContext extends AbstractComponentContext
{
    use HasTranslationsTrait;

    public function __construct(
        private readonly TranslatorService $translator,
    ) {}

    protected function getTranslator(): TranslatorService
    {
        return $this->translator;
    }

    /**
     * @return array{triggerLabel: array{idle: string, copied: string}}
     */
    #[ExposeToClient]
    public function getTranslations(): array
    {
        // translationsWithDefaults() merges user overrides, so it can't be typed more precisely than array.
        // @mago-expect analysis:invalid-return-statement
        return $this->translationsWithDefaults([
            'triggerLabel' => [
                'idle' => 'clipboard.triggerLabelIdle',
                'copied' => 'clipboard.triggerLabelCopied',
            ],
        ]);
    }

    public function getTriggerLabel(): string
    {
        return $this->translationOfCase($this->getTranslations()['triggerLabel'], 'idle');
    }
}
