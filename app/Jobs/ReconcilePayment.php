<?php

namespace App\Jobs;

use App\Commerce\Chapa;
use Illuminate\Contracts\Queue\ShouldBeUnique;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

class ReconcilePayment implements ShouldBeUnique, ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public int $timeout = 28;

    public int $uniqueFor = 240;

    public function __construct(public int $attemptId) {}

    public function uniqueId(): string
    {
        return (string) $this->attemptId;
    }

    /** @return list<int> */
    public function backoff(): array
    {
        return [10, 45, 120];
    }

    public function handle(Chapa $chapa): void
    {
        $chapa->verify($this->attemptId);
        $chapa->finishRequestedCancellation($this->attemptId);
    }
}
