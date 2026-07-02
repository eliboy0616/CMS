<?php

namespace App\Console\Commands;

use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\File;

#[Signature('app:sync-imiss-attachments')]
#[Description('Command description')]
class SyncImissAttachments extends Command
{
    /**
     * Execute the console command.
     */
    public function handle()
    {
        $sourceFolder = '\\\\192.168.42.62\\1sys\\storage\\app\\public\\imiss_attachments';
        $destinationFolder = public_path('imiss_attachments');

        if (!File::exists($destinationFolder)) {
            File::makeDirectory($destinationFolder, 0755, true);
        }

        foreach (File::files($sourceFolder) as $file) {

            $filename = $file->getFilename();

            $source = $sourceFolder . DIRECTORY_SEPARATOR . $filename;
            $destination = $destinationFolder . DIRECTORY_SEPARATOR . $filename;

            if (
                !File::exists($destination)
                ||
                filemtime($source) > filemtime($destination)
            ) {
                File::copy($source, $destination);
            }
        }

        return Command::SUCCESS;
    }
}
