<?php

use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Auth\Notifications\VerifyEmail;

it('renders branded verification and recovery emails in the chosen language', function (string $locale, string $verify, string $reset) {
    app()->setLocale($locale);
    $user = User::factory()->unverified()->create();

    foreach ([[new VerifyEmail, $verify], [new ResetPassword('example-token'), $reset]] as [$notification, $subject]) {
        $message = $notification->toMail($user);
        $html = (string) $message->render();

        expect($message->subject)->toBe($subject)
            ->and($html)->toContain('lang="'.$locale.'"', '/brand/birrcart-horizontal.png', 'alt="BirrCart"', '#0047be', $message->actionText)
            ->and(is_file(public_path('brand/birrcart-horizontal.png')))->toBeTrue();
    }
})->with([
    ['en', 'Verify your email address', 'Reset your password'],
    ['am', 'የኢሜይል አድራሻዎን ያረጋግጡ', 'የይለፍ ቃልዎን ያድሱ'],
]);
