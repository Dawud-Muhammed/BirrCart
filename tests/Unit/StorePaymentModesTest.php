<?php

use App\Commerce\PaymentMethods;
use Tests\TestCase;

uses(TestCase::class);

it('keeps test payments and old test receipts out of customer environments', function (string $environment) {
    $this->app->instance('env', $environment);
    config(['commerce.sandbox_enabled' => true, 'commerce.chapa_enabled' => true,
        'commerce.chapa_mode' => 'test', 'commerce.chapa_secret' => 'CHASECK_TEST-fixture', 'commerce.manual_enabled' => false]);

    expect(PaymentMethods::all())->toBe([])
        ->and(PaymentMethods::canContinue('sandbox', 'demo'))->toBeFalse()
        ->and(PaymentMethods::canContinue('chapa', 'test'))->toBeFalse()
        ->and(PaymentMethods::canContinue('manual', 'demo'))->toBeFalse();

    config(['commerce.chapa_mode' => 'live', 'commerce.chapa_secret' => 'CHASECK-fixture',
        'commerce.manual_enabled' => true, 'commerce.manual_instructions' => 'Transfer instructions']);

    expect(array_keys(PaymentMethods::all()))->toBe(['chapa', 'manual'])
        ->and(PaymentMethods::all()['manual']['mode'])->toBe('live');

    config(['commerce.chapa_enabled' => false, 'commerce.manual_enabled' => false]);

    expect(PaymentMethods::all())->toBe([])
        ->and(PaymentMethods::canContinue('chapa', 'live'))->toBeTrue()
        ->and(PaymentMethods::canContinue('manual', 'live'))->toBeTrue();
})->with(['local', 'staging', 'production']);
