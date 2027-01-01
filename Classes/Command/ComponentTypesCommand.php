<?php

declare(strict_types=1);

namespace Jramke\FluidPrimitives\Command;

use Jramke\FluidPrimitives\Exception\ConfigurationException;
use Jramke\FluidPrimitives\Types\ClientPropsResolver;
use Jramke\FluidPrimitives\Types\TypesFile;
use Jramke\FluidPrimitives\Utility\Typed;
use Symfony\Component\Console\Attribute\AsCommand;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Input\InputOption;
use Symfony\Component\Console\Output\OutputInterface;
use Symfony\Component\Console\Style\SymfonyStyle;
use TYPO3\CMS\Core\Core\Environment;
use TYPO3\CMS\Core\Utility\GeneralUtility;

#[AsCommand(name: 'ui:types', description: 'Write the TypeScript types of the client props of your components')]
class ComponentTypesCommand extends Command
{
    public function __construct(
        private readonly ClientPropsResolver $clientPropsResolver,
    ) {
        parent::__construct();
    }

    protected function configure(): void
    {
        $this->setHelp(
            'Writes one .d.ts file with the props the client gets for every component of your collections, so that ' .
            'mountAll(\'ui:storeMap\', ({ props }) => ...) knows them. What PHP does not say is "any": declare ' .
            'string[] instead of array, and @return array{...} on jsonSerialize(). Commit the file. In your CI, ' .
            '"ui:types && git diff --exit-code types.generated" fails when it is not up to date.',
        );
        $this->addOption(
            'output',
            'o',
            InputOption::VALUE_REQUIRED,
            'The file to write, relative to the root of the project. Your tsconfig.json has to include it.',
            'types.generated/fluid-primitives.d.ts',
        );
    }

    protected function execute(InputInterface $input, OutputInterface $output): int
    {
        $io = new SymfonyStyle($input, $output);
        $option = Typed::string($input->getOption('output'));
        $file = str_starts_with($option, '/') ? $option : Environment::getProjectPath() . '/' . $option;

        try {
            $components = $this->clientPropsResolver->resolveAll();
        } catch (ConfigurationException $exception) {
            $io->error($exception->getMessage());
            return Command::FAILURE;
        }

        GeneralUtility::mkdir_deep(dirname($file));
        if (file_put_contents($file, TypesFile::render($components)) === false) {
            $io->error('Could not write ' . $file);
            return Command::FAILURE;
        }
        $io->success(sprintf('Wrote the types of %d components to %s.', count($components), $option));

        return Command::SUCCESS;
    }
}
