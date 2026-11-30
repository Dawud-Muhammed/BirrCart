<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('payment_attempts', function (Blueprint $table) {
            $table->timestampTz('initialization_requested_at')->nullable();
            $table->timestampTz('cancellation_requested_at')->nullable();
            $table->timestampTz('provider_closed_at')->nullable();
            $table->foreignId('cancellation_actor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->text('cancellation_reason')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('payment_attempts', function (Blueprint $table) {
            $table->dropConstrainedForeignId('cancellation_actor_id');
            $table->dropColumn(['initialization_requested_at', 'cancellation_requested_at', 'provider_closed_at', 'cancellation_reason']);
        });
    }
};
