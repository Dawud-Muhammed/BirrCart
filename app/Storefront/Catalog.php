<?php

namespace App\Storefront;

use Illuminate\Database\Query\Builder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use stdClass;

final class Catalog
{
    public function visible(): Builder
    {
        $now = now();
        $offer = DB::table('promotions')->selectRaw('product_id, min(price_minor) as price_minor')
            ->where('active', true)
            ->where('starts_at', '<=', $now)->where('ends_at', '>', $now)->groupBy('product_id');

        return DB::table('products as p')->leftJoinSub($offer, 'offer', 'offer.product_id', '=', 'p.id')->where('p.active', true)
            ->select('p.id', 'p.slug', 'p.name', 'p.name_am', 'p.kind', 'p.category', 'p.description', 'p.description_am', 'p.price_minor', 'p.stock', 'p.image', 'p.details')
            ->selectRaw('LEAST(p.price_minor, COALESCE(offer.price_minor, p.price_minor)) as selling_minor');
    }

    /** @return array<string, mixed> */
    public function product(stdClass $row): array
    {
        $data = (array) $row;
        $data['price_minor'] = (int) $data['price_minor'];
        $data['selling_minor'] = (int) $data['selling_minor'];
        $data['details'] = json_decode($data['details'] ?? '{}', true) ?? [];

        return $data;
    }

    public function sections(): Builder
    {
        $now = now();

        return DB::table('homepage_sections')->where('active', true)
            ->where(fn (Builder $q) => $q->whereNull('starts_at')->orWhere('starts_at', '<=', $now))
            ->where(fn (Builder $q) => $q->whereNull('ends_at')->orWhere('ends_at', '>', $now))
            ->orderBy('position')->orderBy('id');
    }

    /** @return Collection<int, array<string, mixed>> */
    public function bundleContents(int $bundleId): Collection
    {
        return $this->visible()->join('bundle_items as b', 'b.product_id', '=', 'p.id')
            ->where('b.bundle_id', $bundleId)->addSelect('b.quantity')->orderBy('p.id')->get()->map($this->product(...));
    }
}
