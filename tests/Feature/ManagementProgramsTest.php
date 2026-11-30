<?php

use App\Growth\Programs;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Testing\AssertableInertia as Assert;

function growthTestOrder(?User $customer = null, int $subtotal = 10000): int
{
    return DB::table('orders')->insertGetId(['reference' => Str::upper(Str::random(12)), 'checkout_token' => Str::uuid(),
        'user_id' => $customer?->id, 'name' => 'Test buyer', 'email' => $customer?->email ?? 'buyer@example.test',
        'subtotal_minor' => $subtotal, 'discount_minor' => 0, 'delivery_minor' => 0, 'total_minor' => $subtotal, 'created_at' => now(), 'updated_at' => now()]);
}

function growthTestPrize(): int
{
    DB::table('program_settings')->where('id', 1)->update(['spin_enabled' => true, 'rules_approved_at' => now(), 'rewards_approved_at' => now()]);

    return DB::table('prizes')->insertGetId(['name' => 'Birr 10', 'name_am' => '10 ብር', 'kind' => 'discount', 'value_minor' => 1000, 'weight' => 10000,
        'active' => true, 'created_at' => now(), 'updated_at' => now()]);
}

test('public spins require recorded approvals and the customer quota is enforced in Addis Ababa time', function () {
    $this->get('/spin-and-win')->assertNotFound();
    $buyer = User::factory()->create();
    growthTestPrize();
    DB::table('program_settings')->update(['lifetime_limit' => 2]);
    $this->actingAs($buyer)->get('/spin-and-win')->assertOk()->assertInertia(fn (Assert $page) => $page->component('manage/spin')->where('dailyLimit', 1));
    $this->post('/spin-and-win')->assertRedirect('/spin-and-win');
    $this->post('/spin-and-win')->assertSessionHasErrors('spin');
    expect(DB::table('spins')->count())->toBe(1);
    $this->travel(1)->days();
    $this->post('/spin-and-win')->assertRedirect('/spin-and-win');
    $this->travel(1)->days();
    $this->post('/spin-and-win')->assertSessionHasErrors('spin');
    expect(DB::table('spins')->count())->toBe(2);
});

test('a reward stays with its buyer, expires and is consumed once on its order', function () {
    $buyer = User::factory()->create();
    $stranger = User::factory()->create();
    growthTestPrize();
    $p = app(Programs::class);
    $p->spin($buyer->id);
    $code = DB::table('spins')->value('code');
    expect(fn () => $p->quoteReward($code, $stranger->id, 1000))->toThrow(ValidationException::class);
    $order = growthTestOrder($buyer);
    $other = growthTestOrder($buyer);
    expect($p->redeemReward($code, $buyer->id, $order, 400))->toBe(400);
    expect($p->redeemReward($code, $buyer->id, $order, 400))->toBe(400);
    expect(fn () => $p->redeemReward($code, $buyer->id, $other, 400))->toThrow(ValidationException::class);
    $p->spin($stranger->id);
    $fresh = DB::table('spins')->where('user_id', $stranger->id)->value('code');
    $this->travel(8)->days();
    expect(fn () => $p->quoteReward($fresh, $stranger->id, 1000))->toThrow(ValidationException::class);
});

test('a product reward discounts one eligible unit and requires that product in the cart', function () {
    $buyer = User::factory()->create();
    $id = growthTestPrize();
    $product = DB::table('products')->insertGetId(['slug' => 'book', 'name' => 'Book', 'category' => 'Office', 'kind' => 'physical', 'price_minor' => 850, 'stock' => 4]);
    DB::table('prizes')->where('id', $id)->update(['kind' => 'product_offer', 'product_id' => $product]);
    $p = app(Programs::class);
    $p->spin($buyer->id);
    $code = DB::table('spins')->value('code');
    expect(fn () => $p->quoteReward($code, $buyer->id, 1700, []))->toThrow(ValidationException::class);
    expect($p->quoteReward($code, $buyer->id, 1700, [['product_id' => $product, 'quantity' => 2, 'unit_minor' => 850]]))->toBe(850);
});

test('referrals lock terms at checkout and a later refund posts a single adjustment to a paid commission', function () {
    $owner = User::factory()->create(['role' => 'owner', 'two_factor_confirmed_at' => now()]);
    $publisher = User::factory()->create();
    $customer = User::factory()->create();
    DB::table('program_settings')->update(['affiliate_enabled' => true, 'commission_bps' => 500, 'payout_days' => 0]);
    $this->actingAs($publisher)->post('/affiliate-program/apply', ['accept' => 1])->assertRedirect();
    $affiliate = DB::table('affiliates')->first();
    $this->actingAs($owner)->withSession(['mfa.user_id' => $owner->id])->post('/owner/manage/affiliates', ['id' => $affiliate->id, 'decision' => 'approved'])->assertSessionHasNoErrors();
    $this->get('/r/'.$affiliate->code)->assertCookie('birrcart_ref');
    $request = Request::create('/');
    $request->cookies->set('birrcart_ref', $affiliate->code.':'.now()->addDay()->timestamp);
    $request->setUserResolver(fn () => $customer);
    $p = app(Programs::class);
    expect($p->activeReferral($request))->toBe($affiliate->id);
    $order = growthTestOrder($customer);
    $product = DB::table('products')->insertGetId(['name' => 'Physical', 'slug' => 'physical', 'kind' => 'physical', 'category' => 'Office', 'price_minor' => 10000, 'stock' => 2]);
    DB::table('order_lines')->insert(['product_id' => $product, 'order_id' => $order, 'kind' => 'physical', 'name' => 'Physical', 'category' => 'Office',
        'quantity' => 1, 'unit_minor' => 10000, 'total_minor' => 10000, 'components' => '[]']);
    DB::table('orders')->where('id', $order)->update(['discount_minor' => 2000, 'total_minor' => 8000]);
    $p->attribute($order, $affiliate->id);
    $p->attribute($order, $affiliate->id);
    DB::table('program_settings')->update(['commission_bps' => 2000]);
    $p->syncCommission($order);
    expect(DB::table('commissions')->count())->toBe(0);
    DB::table('orders')->where('id', $order)->update(['status' => 'completed', 'payment_status' => 'verified', 'paid_at' => now()]);
    $p->syncCommission($order);
    $p->syncCommission($order);
    $commission = DB::table('commissions')->sole();
    expect($commission->amount_minor)->toBe(400);
    $p->decideCommission($commission->id, 'approved', null, $owner->id);
    $p->decideCommission($commission->id, 'paid', 'demo-transfer-001', $owner->id);
    $p->decideCommission($commission->id, 'paid', 'demo-transfer-001', $owner->id);
    $this->actingAs($publisher)->get('/affiliate-program')->assertInertia(fn (Assert $page) => $page->component('manage/affiliate')->where('entries.data.0.amount_minor', 400)
        ->missing('entries.data.0.email')->missing('entries.data.0.order_id')->missing('entries.data.0.reference'));
    DB::table('orders')->where('id', $order)->update(['status' => 'refunded', 'payment_status' => 'refunded']);
    $p->syncCommission($order);
    $p->syncCommission($order);
    expect(DB::table('commission_adjustments')->sole()->amount_minor)->toBe(-400);
    expect(DB::table('management_history')->where('subject', 'commission')->where('action', 'paid')->count())->toBe(1);
});

test('changing prize definitions pauses public access and limits owner actions by role', function () {
    $customer = User::factory()->create();
    $this->actingAs($customer)->get('/owner')->assertForbidden();
    $id = growthTestPrize();
    $data = ['id' => $id, 'name' => 'No win', 'name_am' => 'በድጋሚ ይሞክሩ', 'kind' => 'none', 'weight' => 10000, 'valid_days' => 1, 'active' => true,
        'version' => DB::table('prizes')->selectRaw('xmin::text as version')->where('id', $id)->value('version')];
    $this->post('/owner/manage/prizes', $data)->assertForbidden();
    $owner = User::factory()->create(['role' => 'owner', 'two_factor_confirmed_at' => now()]);
    $this->actingAs($owner)->withSession(['mfa.user_id' => $owner->id])->post('/owner/manage/prizes', $data)->assertSessionHasNoErrors();
    $this->get('/spin-and-win')->assertNotFound();
    $this->assertDatabaseHas('prizes', ['id' => $id, 'kind' => 'none']);
});

test('an owner can update catalog and inspect reports and search while a customer cannot', function () {
    $owner = User::factory()->create(['role' => 'owner', 'two_factor_confirmed_at' => now()]);
    $this->actingAs($owner)->withSession(['mfa.user_id' => $owner->id]);
    $this->post('/owner/manage/products', ['slug' => 'notebook-demo', 'kind' => 'physical', 'name' => 'Notebook', 'name_am' => 'ደብተር', 'category' => 'Stationery',
        'price_minor' => 12000, 'stock' => 10, 'active' => 1])->assertSessionHasNoErrors();
    $this->get('/owner/manage/products?q=book&status=active')->assertInertia(fn (Assert $page) => $page->component('manage/owner')->where('records.total', 1));
    $this->get('/owner/manage/reports')->assertInertia(fn (Assert $page) => $page->component('manage/owner')->where('reports.orders', 0)->where('reports.grossMinor', 0));
    $this->actingAs(User::factory()->create())->get('/owner/manage/reports')->assertForbidden();
});

test('owner uploads and replaces a private digital version with history', function () {
    Storage::fake('local');
    $owner = User::factory()->create(['role' => 'owner', 'two_factor_confirmed_at' => now()]);
    $this->actingAs($owner)->withSession(['mfa.user_id' => $owner->id]);
    $id = DB::table('products')->insertGetId(['name' => 'Resource', 'slug' => 'resource', 'category' => 'Study', 'kind' => 'digital', 'price_minor' => 3000]);
    $this->post('/owner/manage/files', ['product_id' => $id, 'name' => 'first.txt',
        'file' => UploadedFile::fake()->createWithContent('first.txt', 'First original private digital file.'),
    ])->assertSessionHasNoErrors();
    $original = DB::table('digital_files')->sole();
    $this->post('/owner/manage/files', ['product_id' => $id, 'name' => 'next.txt', 'replace_id' => $original->id,
        'file' => UploadedFile::fake()->createWithContent('next.txt', 'Second private digital file.'),
    ])->assertSessionHasNoErrors();
    Storage::disk('local')->assertExists($original->path);
    $this->assertDatabaseHas('digital_files', ['id' => $original->id, 'active' => false]);
    $this->assertDatabaseHas('digital_files', ['name' => 'next.txt', 'active' => true]);
    $this->get('/owner/manage/files')->assertInertia(fn (Assert $page) => $page->where('records.total', 2)->missing('records.data.0.path'));
});

test('owner approval checks current prize probabilities and eligibility blocks unverified accounts', function () {
    $owner = User::factory()->create(['role' => 'owner', 'two_factor_confirmed_at' => now()]);
    $this->actingAs($owner)->withSession(['mfa.user_id' => $owner->id]);
    $data = ['affiliate_enabled' => false, 'referral_days' => 12, 'commission_bps' => 0, 'payout_days' => 12, 'eligible_kinds' => ['digital'],
        'spin_enabled' => true, 'rules_approved' => true, 'rewards_approved' => true, 'daily_limit' => 1, 'lifetime_limit' => 2, 'verified_only' => true, 'minimum_account_days' => 0,
        'version' => DB::table('program_settings')->selectRaw('xmin::text as version')->value('version')];
    $this->post('/owner/manage/settings', $data)->assertSessionHasErrors('spin_enabled');
    growthTestPrize();
    $buyer = User::factory()->unverified()->create();
    $this->actingAs($buyer)->post('/spin-and-win')->assertSessionHasErrors('spin');
    expect(DB::table('spins')->count())->toBe(0);
});

test('sales export and queue operations are restricted to the owner with a verified session', function () {
    $export = '/owner/reports/export';
    $jobs = '/owner/manage/jobs';
    foreach ([$export, $jobs] as $path) {
        $this->get($path)->assertRedirect(route('login'));
    }
    foreach (['customer', 'delivery'] as $role) {
        $this->actingAs(User::factory()->create(['role' => $role]));
        $this->get($export)->assertForbidden();
        $this->get($jobs)->assertForbidden();
        $this->post($jobs)->assertForbidden();
    }
    $owner = User::factory()->create(['role' => 'owner', 'two_factor_confirmed_at' => now()]);
    $this->actingAs($owner)->get($export)->assertRedirect(route('login'));
    $this->actingAs($owner)->withSession(['mfa.user_id' => $owner->id]);
    $this->get($jobs)->assertOk();
    $order = growthTestOrder();
    $product = DB::table('products')->insertGetId(['slug' => 'paper', 'name' => 'Paper', 'category' => 'Office', 'kind' => 'physical', 'price_minor' => 10000]);
    DB::table('order_lines')->insert(['order_id' => $order, 'product_id' => $product, 'name' => 'Paper', 'category' => 'Office', 'kind' => 'physical',
        'quantity' => 1, 'unit_minor' => 10000, 'total_minor' => 10000, 'components' => '[]']);
    DB::table('orders')->where('id', $order)->update(['paid_at' => now(), 'payment_status' => 'verified']);
    $csv = $this->get($export)->assertOk()->assertDownload()->streamedContent();
    expect($csv)->toContain('Paper,1,10000')->toContain('santim')->not->toContain('buyer@example.test');
});

test('an owner can schedule an attributed customer review in both languages', function () {
    $owner = User::factory()->create(['role' => 'owner', 'two_factor_confirmed_at' => now()]);
    $this->actingAs($owner)->withSession(['mfa.user_id' => $owner->id])->post('/owner/manage/homepage', [
        'slot' => 'review', 'active' => true, 'title' => 'Test reviewer', 'title_am' => 'ደንበኛ', 'body' => 'Sample comment', 'body_am' => 'አስተያየት',
        'position' => 1, 'starts_at' => now()->addDay()->toIso8601String(),
    ])->assertSessionHasNoErrors();
    $this->get('/')->assertInertia(fn (Assert $page) => $page->has('sections', 0));
    $this->travel(2)->days();
    $this->get('/')->assertInertia(fn (Assert $page) => $page->where('sections.0.slot', 'review')->where('sections.0.body_am', 'አስተያየት'));
});
