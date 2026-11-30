<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('products', function (Blueprint $t) {
            $t->id();
            $t->string('slug')->unique();
            $t->string('name');
            $t->string('name_am')->default('');
            $t->string('category')->index();
            $t->enum('kind', ['physical', 'digital', 'service', 'bundle'])->index();
            $t->text('description')->default('');
            $t->text('description_am')->default('');
            $t->unsignedBigInteger('price_minor');
            $t->unsignedInteger('stock')->default(0);
            $t->boolean('active')->default(false);
            $t->string('image')->nullable();
            $t->json('details')->nullable();
            $t->timestampsTz();
        });
        Schema::create('bundle_items', function (Blueprint $t) {
            $t->foreignId('bundle_id')->constrained('products')->cascadeOnDelete();
            $t->foreignId('product_id')->constrained('products')->restrictOnDelete();
            $t->unsignedInteger('quantity')->default(1);
            $t->primary(['bundle_id', 'product_id']);
        });
        Schema::create('promotions', function (Blueprint $t) {
            $t->id();
            $t->foreignId('product_id')->constrained()->restrictOnDelete();
            $t->string('name');
            $t->unsignedBigInteger('price_minor');
            $t->timestampTz('starts_at');
            $t->timestampTz('ends_at');
            $t->boolean('active')->default(false);
            $t->timestampsTz();
            $t->index(['product_id', 'active', 'starts_at', 'ends_at']);
        });
        Schema::create('digital_files', function (Blueprint $t) {
            $t->id();
            $t->foreignId('product_id')->constrained()->restrictOnDelete();
            $t->string('disk')->default('local');
            $t->string('path');
            $t->string('name');
            $t->boolean('active')->default(true);
            $t->timestampsTz();
        });
        Schema::create('delivery_zones', function (Blueprint $t) {
            $t->id();
            $t->string('name')->unique();
            $t->string('name_am')->default('');
            $t->unsignedBigInteger('fee_minor');
            $t->boolean('active')->default(false);
            $t->timestampsTz();
        });
        Schema::create('orders', function (Blueprint $t) {
            $t->id();
            $t->string('reference', 40)->unique();
            $t->uuid('checkout_token')->unique();
            $t->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $t->string('name');
            $t->string('email');
            $t->string('phone')->nullable();
            $t->text('address')->nullable();
            $t->foreignId('zone_id')->nullable()->constrained('delivery_zones')->restrictOnDelete();
            $t->string('zone_name')->nullable();
            $t->unsignedBigInteger('subtotal_minor');
            $t->unsignedBigInteger('discount_minor');
            $t->unsignedBigInteger('delivery_minor');
            $t->unsignedBigInteger('total_minor');
            $t->string('currency', 3)->default('ETB');
            $t->string('status')->default('pending_payment')->index();
            $t->string('payment_status')->default('pending')->index();
            $t->timestampTz('paid_at')->nullable();
            $t->timestampsTz();
            $t->index(['user_id', 'created_at']);
        });
        Schema::create('order_lines', function (Blueprint $t) {
            $t->id();
            $t->foreignId('order_id')->constrained()->cascadeOnDelete();
            $t->foreignId('product_id')->constrained()->restrictOnDelete();
            $t->foreignId('promotion_id')->nullable()->constrained()->restrictOnDelete();
            $t->string('kind');
            $t->string('name');
            $t->string('name_am')->default('');
            $t->string('category');
            $t->unsignedInteger('quantity');
            $t->unsignedBigInteger('unit_minor');
            $t->unsignedBigInteger('total_minor');
            $t->json('components');
            $t->unique(['order_id', 'product_id']);
        });
        Schema::create('payment_attempts', function (Blueprint $t) {
            $t->id();
            $t->foreignId('order_id')->unique()->constrained()->cascadeOnDelete();
            $t->string('reference')->unique();
            $t->string('method');
            $t->string('mode');
            $t->string('status')->default('pending');
            $t->string('provider_reference')->nullable();
            $t->unique(['method', 'mode', 'provider_reference']);
            $t->text('payment_url')->nullable();
            $t->text('instructions')->nullable();
            $t->text('evidence')->nullable();
            $t->text('review_note')->nullable();
            $t->foreignId('reviewer_id')->nullable()->constrained('users')->nullOnDelete();
            $t->timestampTz('reviewed_at')->nullable();
            $t->timestampTz('last_checked_at')->nullable();
            $t->string('issue')->nullable();
            $t->timestampsTz();
            $t->index(['method', 'status', 'last_checked_at']);
        });
        Schema::create('reserved_stock', function (Blueprint $t) {
            $t->foreignId('order_id')->constrained()->cascadeOnDelete();
            $t->foreignId('product_id')->constrained()->restrictOnDelete();
            $t->unsignedInteger('quantity');
            $t->primary(['order_id', 'product_id']);
        });
        Schema::create('order_files', function (Blueprint $t) {
            $t->id();
            $t->foreignId('order_id')->constrained()->cascadeOnDelete();
            $t->foreignId('digital_file_id')->constrained()->restrictOnDelete();
            $t->unique(['order_id', 'digital_file_id']);
        });
        Schema::create('entitlements', function (Blueprint $t) {
            $t->id();
            $t->foreignId('order_id')->constrained()->cascadeOnDelete();
            $t->foreignId('digital_file_id')->constrained()->restrictOnDelete();
            $t->timestampTz('granted_at');
            $t->timestampTz('revoked_at')->nullable();
            $t->unique(['order_id', 'digital_file_id']);
        });
        Schema::create('shipments', function (Blueprint $t) {
            $t->id();
            $t->foreignId('order_id')->unique()->constrained()->cascadeOnDelete();
            $t->foreignId('staff_id')->nullable()->constrained('users')->nullOnDelete();
            $t->string('status')->default('pending')->index();
            $t->text('reason')->nullable();
            $t->timestampsTz();
            $t->index(['staff_id', 'status']);
        });
        Schema::create('service_orders', function (Blueprint $t) {
            $t->id();
            $t->foreignId('order_id')->constrained()->cascadeOnDelete();
            $t->foreignId('product_id')->constrained()->restrictOnDelete();
            $t->string('name');
            $t->text('brief');
            $t->unsignedInteger('quantity');
            $t->string('status')->default('pending')->index();
            $t->unique(['order_id', 'product_id']);
            $t->timestampsTz();
        });
        Schema::create('order_events', function (Blueprint $t) {
            $t->id();
            $t->foreignId('order_id')->constrained()->cascadeOnDelete();
            $t->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete();
            $t->string('event');
            $t->text('note')->nullable();
            $t->boolean('public')->default(true);
            $t->timestampTz('created_at');
            $t->index(['order_id', 'created_at']);
        });
    }

    public function down(): void
    {
        foreach (['order_events', 'service_orders', 'shipments', 'entitlements', 'order_files', 'reserved_stock', 'payment_attempts', 'order_lines', 'orders', 'delivery_zones', 'digital_files', 'promotions', 'bundle_items', 'products'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
