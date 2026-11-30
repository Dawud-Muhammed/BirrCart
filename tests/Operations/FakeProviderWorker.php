<?php

use Illuminate\Contracts\Console\Kernel;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Symfony\Component\Console\Input\ArrayInput;

require __DIR__.'/../../vendor/autoload.php';
$app = require __DIR__.'/../../bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();
if (! $app->environment('testing') || ! preg_match('/^birrcart_ops_[a-f0-9]{16}$/D', DB::getDatabaseName())) {
    throw new RuntimeException('This worker requires the queue proof database.');
}
$fixtures = json_decode(file_get_contents(getenv('BIRRCART_PROOF_RESPONSES')), true, flags: JSON_THROW_ON_ERROR);
Http::preventStrayRequests();
Http::fake(function (Request $request) use ($fixtures) {
    $reference = basename(parse_url($request->url(), PHP_URL_PATH));
    if ($request->method() !== 'GET' || ! isset($fixtures[$reference])
        || $request->url() !== 'https://api.chapa.co/v1/transaction/verify/'.$reference
        || ! $request->hasHeader('Authorization', 'Bearer CHASECK_TEST-synthetic-proof')) {
        throw new LogicException('Unexpected request from the queue proof worker.');
    }

    return Http::response(['status' => 'success', 'data' => [
        'status' => 'success', 'tx_ref' => $reference, 'reference' => 'proof-'.$reference, 'mode' => 'test',
        'currency' => 'ETB', 'amount' => $fixtures[$reference],
    ]]);
});
exit($app->handleCommand(new ArrayInput(['command' => 'queue:work', 'connection' => 'database', '--sleep' => 1, '--timeout' => 32, '--tries' => 3])));
