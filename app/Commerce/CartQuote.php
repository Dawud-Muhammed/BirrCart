<?php

namespace App\Commerce;

use App\Growth\Programs;
use Illuminate\Support\Facades\DB;

final class CartQuote
{
    /**
     * @param  array<int,int>  $cart
     * @return array{cart:array{items:list<array<string,mixed>>,subtotal_minor:int,discount_minor:int,delivery_minor:int,total_minor:int,requires_delivery:bool,requires_service:bool,issues:list<string>},zone: ?\stdClass,stock:array<int,int>,services:array<int,array{name:string,quantity:int}>,files:array<int,int>}
     */
    public function calculate(array $cart, ?int $zoneId, ?string $reward, ?int $userId, bool $lock = false): array
    {
        $ids = array_keys($cart);
        $parts = DB::table('bundle_items')->whereIn('bundle_id', $ids)->orderBy('product_id')->get()->groupBy('bundle_id');
        $allIds = array_unique(array_merge($ids, $parts->flatten(1)->pluck('product_id')->all()));
        $query = DB::table('products')->whereIn('id', $allIds)->orderBy('id');
        $products = ($lock ? $query->lockForUpdate() : $query)->get()->keyBy('id');
        $promos = DB::table('promotions')->whereIn('product_id', $ids)->where('active', true)
            ->where('starts_at', '<=', now())->where('ends_at', '>', now())->orderBy('price_minor')->orderBy('id')->get()->groupBy('product_id');
        $files = DB::table('digital_files')->whereIn('product_id', $allIds)->where('active', true)->get()->groupBy('product_id');
        $items = $issues = $stock = $services = $fileIds = [];
        $subtotal = 0;

        foreach ($cart as $id => $qty) {
            $product = $products->get($id);
            if (! $product || ! $product->active || $qty < 1 || $qty > 99) {
                $issues[] = __('An item in your bag is unavailable. Remove it to continue.');
                // Preserve the removal control when the owner retires an existing product.
                if (! $product) {
                    continue;
                }
            }
            $promo = $promos->get($id)?->first();
            $promoted = $promo && $promo->price_minor < $product->price_minor;
            $unit = (int) ($promoted ? $promo->price_minor : $product->price_minor);
            $components = [];
            $contents = $product->kind === 'bundle' ? $parts->get($id, collect()) : collect([(object) ['product_id' => $id, 'quantity' => 1]]);
            if ($contents->isEmpty()) {
                $issues[] = __('This bundle has no available contents.');
            }
            foreach ($contents as $member) {
                $part = $products->get($member->product_id);
                if (! $part || ! $part->active || $part->kind === 'bundle' || $member->quantity < 1) {
                    $issues[] = __('A bundle component is unavailable.');

                    continue;
                }
                $count = $qty * $member->quantity;
                $components[] = ['product_id' => $part->id, 'name' => $part->name, 'kind' => $part->kind, 'quantity' => $member->quantity];
                if ($part->kind === 'physical') {
                    $stock[$part->id] = ($stock[$part->id] ?? 0) + $count;
                }
                if ($part->kind === 'service') {
                    $services[$part->id] = ['name' => $part->name, 'quantity' => ($services[$part->id]['quantity'] ?? 0) + $count];
                }
                if ($part->kind === 'digital') {
                    $available = $files->get($part->id, collect());
                    if ($available->isEmpty()) {
                        $issues[] = __('A purchased file is unavailable. Please contact support.');
                    }
                    foreach ($available as $file) {
                        $fileIds[$file->id] = $file->id;
                    }
                }
            }
            $subtotal += $unit * $qty;
            $items[] = [
                'product_id' => $product->id, 'slug' => $product->slug, 'kind' => $product->kind,
                'name' => $product->name, 'name_am' => $product->name_am, 'category' => $product->category,
                'image' => $product->image, 'promotion_id' => $promoted ? $promo->id : null,
                'components' => $components, 'quantity' => $qty, 'unit_minor' => $unit, 'total_minor' => $unit * $qty,
            ];
        }
        foreach ($stock as $productId => $needed) {
            if ($products->get($productId)->stock < $needed) {
                $issues[] = __('Insufficient stock for :name.', ['name' => $products->get($productId)->name]);
            }
        }
        $zone = $stock && $zoneId ? DB::table('delivery_zones')->where('id', $zoneId)->where('active', true)->first() : null;
        if ($stock && $zoneId && ! $zone) {
            $issues[] = __('This address is outside our delivery area. Choose a supported area to continue.');
        }
        $discount = $reward ? app(Programs::class)->quoteReward($reward, $userId, $subtotal, $items) : 0;
        $fee = (int) ($zone->fee_minor ?? 0);

        return [
            'cart' => ['items' => $items, 'subtotal_minor' => $subtotal, 'discount_minor' => $discount,
                'delivery_minor' => $fee, 'total_minor' => $subtotal - $discount + $fee,
                'requires_delivery' => (bool) $stock, 'requires_service' => (bool) $services,
                'issues' => array_values(array_unique($issues))],
            'zone' => $zone, 'stock' => $stock, 'services' => $services, 'files' => $fileIds,
        ];
    }
}
