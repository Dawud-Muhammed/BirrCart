<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('program_settings', function (Blueprint $table) {
            $table->boolean('verified_only')->default(true);
            $table->unsignedSmallInteger('minimum_account_days')->default(0);
        });
    }

    public function down(): void
    {
        Schema::table('program_settings', fn (Blueprint $table) => $table->dropColumn(['verified_only', 'minimum_account_days']));
    }
};
