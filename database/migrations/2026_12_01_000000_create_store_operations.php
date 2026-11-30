<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('order_updates', function (Blueprint $table) {
            $table->foreignId('event_id')->primary()->constrained('order_events')->cascadeOnDelete();
            $table->timestampTz('published_at');
        });
        Schema::create('checkout_visits', function (Blueprint $table) {
            $table->uuid('checkout_token')->primary();
            $table->timestampTz('started_at')->index();
        });
        Schema::table('users', fn (Blueprint $table) => $table->softDeletesTz());
    }

    public function down(): void
    {
        Schema::table('users', fn (Blueprint $table) => $table->dropSoftDeletes());
        Schema::dropIfExists('checkout_visits');
        Schema::dropIfExists('order_updates');
    }
};
