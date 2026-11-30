<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('program_settings', function (Blueprint $t) {
            $t->id();
            $t->string('whatsapp_url')->nullable();
            $t->string('telegram_url')->nullable();
            $t->boolean('affiliate_enabled')->default(false);
            $t->unsignedInteger('referral_days')->default(30);
            $t->unsignedInteger('commission_bps')->default(0);
            $t->unsignedInteger('payout_days')->default(30);
            $t->json('eligible_kinds');
            $t->boolean('spin_enabled')->default(false);
            $t->timestampTz('rules_approved_at')->nullable();
            $t->timestampTz('rewards_approved_at')->nullable();
            $t->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $t->unsignedInteger('daily_limit')->default(1);
            $t->unsignedInteger('lifetime_limit')->default(1);
        });
        DB::table('program_settings')->insert(['id' => 1, 'eligible_kinds' => json_encode(['physical', 'digital', 'bundle', 'service'])]);
        Schema::create('affiliates', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->unique()->constrained()->restrictOnDelete();
            $t->string('code', 32)->unique();
            $t->string('status', 16)->default('pending')->index();
            $t->timestampsTz();
        });
        Schema::create('referrals', function (Blueprint $t) {
            $t->id();
            $t->foreignId('affiliate_id')->constrained()->restrictOnDelete();
            $t->foreignId('order_id')->unique()->constrained()->restrictOnDelete();
            $t->unsignedInteger('rate_bps');
            $t->unsignedInteger('payout_days');
            $t->unsignedBigInteger('eligible_minor');
            $t->timestampsTz();
        });
        Schema::create('commissions', function (Blueprint $t) {
            $t->id();
            $t->foreignId('referral_id')->unique()->constrained()->restrictOnDelete();
            $t->unsignedBigInteger('amount_minor');
            $t->string('status', 16)->default('pending')->index();
            $t->timestampTz('payable_at');
            $t->string('payout_reference')->nullable()->unique();
            $t->timestampTz('paid_at')->nullable();
            $t->timestampsTz();
        });
        Schema::create('commission_adjustments', function (Blueprint $t) {
            $t->id();
            $t->foreignId('commission_id')->unique()->constrained()->restrictOnDelete();
            $t->bigInteger('amount_minor');
            $t->string('reason');
            $t->timestampsTz();
        });
        Schema::create('prizes', function (Blueprint $t) {
            $t->id();
            $t->string('name');
            $t->string('name_am');
            $t->string('kind', 16);
            $t->unsignedInteger('weight');
            $t->unsignedBigInteger('value_minor')->default(0);
            $t->foreignId('product_id')->nullable()->constrained()->restrictOnDelete();
            $t->unsignedInteger('valid_days')->default(7);
            $t->boolean('active')->default(false);
            $t->timestampsTz();
        });
        Schema::create('spins', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->restrictOnDelete();
            $t->foreignId('prize_id')->constrained()->restrictOnDelete();
            $t->string('label');
            $t->string('label_am');
            $t->string('kind', 16);
            $t->unsignedBigInteger('value_minor');
            $t->foreignId('product_id')->nullable()->constrained()->restrictOnDelete();
            $t->string('code', 40)->nullable()->unique();
            $t->timestampTz('expires_at')->nullable();
            $t->foreignId('order_id')->nullable()->unique()->constrained()->restrictOnDelete();
            $t->timestampTz('redeemed_at')->nullable();
            $t->timestampsTz();
            $t->index(['user_id', 'created_at']);
        });
        Schema::create('homepage_sections', function (Blueprint $t) {
            $t->id();
            $t->string('slot');
            $t->foreignId('product_id')->nullable()->constrained()->restrictOnDelete();
            $t->string('title');
            $t->string('title_am');
            $t->text('body')->nullable();
            $t->text('body_am')->nullable();
            $t->timestampTz('starts_at')->nullable();
            $t->timestampTz('ends_at')->nullable();
            $t->unsignedInteger('position')->default(0);
            $t->boolean('active')->default(false);
            $t->timestampsTz();
        });
        Schema::create('management_history', function (Blueprint $t) {
            $t->id();
            $t->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete();
            $t->string('subject');
            $t->unsignedBigInteger('subject_id');
            $t->string('action');
            $t->json('changes');
            $t->timestampTz('created_at');
            $t->index(['subject', 'subject_id']);
        });
    }

    public function down(): void
    {
        foreach (['management_history', 'homepage_sections', 'spins', 'prizes', 'commission_adjustments', 'commissions', 'referrals', 'affiliates', 'program_settings'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
