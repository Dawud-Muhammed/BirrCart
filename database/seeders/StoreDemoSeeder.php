<?php

namespace Database\Seeders;

use App\Models\Product;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

final class StoreDemoSeeder extends Seeder
{
    public function run(): void
    {
        if (! app()->environment(['local', 'testing', 'staging'])) {
            throw new \RuntimeException('Demo inventory may only be seeded locally, in tests or staging.');
        }
        $disk = config('filesystems.default');
        if (! in_array($disk, ['local', 's3'], true)) {
            throw new \RuntimeException('Demo files require a private local or S3 disk.');
        }
        DB::transaction(function () use ($disk): void {
            $notebook = $this->add('studio-notebook', 'Studio Notes', 'ስቱዲዮ ማስታወሻ', 'physical', 'Stationery', 45000,
                'A forest-green clothbound A5 notebook with cream lined pages and a gold-stamped cover.',
                'በጥቁር አረንጓዴ ጨርቅ የተሸፈነ፣ ባለመስመር ገጾችና ወርቃማ ሽፋን ያለው የA5 ማስታወሻ።', stock: 30);
            $downloads = [
                ['weekly-planner', 'Weekly Planner', 'ሳምንታዊ እቅድ ማውጫ', 'Business Owners', 18000, 'Three undated worksheets for a weekly overview, daily plan and end-of-week reflection.', 'የሳምንት እቅድ፣ የዕለት ተዕለት ተግባርና የሳምንት ግምገማ ለማዘጋጀት ሦስት ቀን ያልተጻፈባቸው ገጾች።'],
                ['application-log', 'Application Log', 'የሥራ ማመልከቻ መዝገብ', 'Job Seekers', 12000, 'Track a job opportunity, required documents, interviews and follow-up dates on one sheet.', 'የሥራ እድሎችን፣ ሰነዶችን፣ ቃለ መጠይቆችንና ቀጠሮዎችን በአንድ ገጽ ይመዝግቡ።'],
                ['study-plan', 'Study Plan', 'የጥናት እቅድ', 'Students', 12000, 'Set a learning goal, schedule practice and plan your next review.', 'የጥናት ግብ፣ ልምምድና የክለሳ ጊዜ ያቅዱ።'],
                ['content-calendar', 'Content Calendar', 'የይዘት ቀን መቁጠሪያ', 'Content Creators', 15000, 'Plan an editorial week by channel, format, owner and publication date.', 'የሳምንቱን ይዘት በሚዲያ፣ በቅርጽ፣ በአዘጋጅና በቀን ያቅዱ።'],
                ['stock-worksheet', 'Stock Worksheet', 'የዕቃ ቆጠራ ቅጽ', 'Small Businesses', 13500, 'Record receipts, sales and a reorder point for one stock item.', 'ለአንድ የዕቃ አይነት ገቢን፣ ሽያጭንና የዳግም ትዕዛዝ ደረጃን ይመዝግቡ።'],
                ['client-brief', 'Client Brief', 'የደንበኛ ፕሮጀክት መግለጫ', 'Designers', 15000, 'Collect a client’s context, audience, creative direction and delivery requirements.', 'የደንበኛውን ዳራ፣ ታዳሚ፣ አቅጣጫና የማስረከቢያ ፍላጎት ይመዝግቡ።'],
            ];
            $ids = [];
            $stockWorksheetCreated = false;
            foreach ($downloads as [$slug, $name, $am, $category, $price, $desc, $descAm]) {
                $product = $this->add($slug, $name, $am, 'digital', $category, $price, $desc, $descAm, [
                    'format' => 'A4 PDF · English', 'format_am' => 'A4 PDF · በእንግሊዝኛ',
                    'benefits' => 'Print at actual size whenever you need a fresh copy.', 'benefits_am' => 'አዲስ ቅጽ ሲያስፈልግዎ በዋናው መጠን ያትሙ።',
                ]);
                $id = (int) $product->getKey();
                $ids[$slug] = $id;
                if ($slug === 'stock-worksheet') {
                    $stockWorksheetCreated = $product->wasRecentlyCreated;
                }
                if ($product->getAttribute('kind') === 'digital') {
                    $this->seedFile($disk, $id, $slug, $name);
                }
            }
            if (! isset($ids['weekly-planner'], $ids['content-calendar'], $ids['stock-worksheet'])) {
                throw new \RuntimeException('The demo pack requires its planner, calendar and stock worksheet.');
            }
            $services = [
                ['Brand Starter Session', 'የብራንድ መነሻ ምክክር', 'Branding', 'A 45-minute consultation and a one-page visual direction guide.', 'የ45 ደቂቃ ምክክርና ባለአንድ ገጽ የንድፍ መመሪያ።', 150000],
                ['Poster Design', 'የፖስተር ንድፍ', 'Design', 'One A4 event poster, supplied as a print PDF and a JPG.', 'አንድ የA4 ዝግጅት ፖስተር በPDF እና JPG።', 100000],
                ['Social Media Plan', 'የማኅበራዊ ሚዲያ እቅድ', 'Social Media', 'A one-week schedule for five posts on one social channel.', 'በአንድ የማኅበራዊ ሚዲያ ጣቢያ ለአምስት ልጥፎች የአንድ ሳምንት እቅድ።', 140000],
                ['Short Video Edit', 'አጭር ቪዲዮ ኤዲቲንግ', 'Video Editing', 'One 30-second vertical edit using footage you provide.', 'እርስዎ ከሚሰጡት ቀረጻ አንድ የ30 ሰከንድ ቋሚ ቪዲዮ።', 180000],
                ['Content Writing', 'የይዘት ዝግጅት', 'Content Creation', 'Three edited captions tailored to your brand.', 'ለብራንድዎ የተዘጋጁ ሦስት አጫጭር ጽሑፎች።', 95000],
                ['Website Design Review', 'የድረ ገጽ ንድፍ ግምገማ', 'Website Design', 'An annotated review of one website homepage.', 'ለአንድ የድረ ገጽ ዋና ገጽ ከማብራሪያ ጋር ግምገማ።', 200000],
                ['Product Catalogue Layout', 'የምርት ካታሎግ ንድፍ', 'Catalogue Design', 'A four-page catalogue layout from your supplied product information.', 'እርስዎ ከሚሰጡት መረጃ የተዘጋጀ ባለአራት ገጽ ካታሎግ።', 250000],
                ['Campaign Planning', 'የማስታወቂያ እቅድ', 'Digital Marketing', 'A campaign outline with a channel plan and a measurement checklist.', 'የሚዲያ እቅድና የውጤት መለኪያ ያለው የዘመቻ ንድፍ።', 220000],
            ];
            $serviceIds = [];
            foreach ($services as [$name, $am, $category, $desc, $descAm, $price]) {
                $service = $this->add(Str::slug($name), $name, $am, 'service', $category, $price, $desc, $descAm, [
                    'deliverables' => $desc, 'deliverables_am' => $descAm, 'turnaround' => '3 business days after the brief is accepted', 'turnaround_am' => 'መግለጫው ከተቀበለ በኋላ በ3 የሥራ ቀናት',
                    'revisions' => 'One revision', 'revisions_am' => 'አንድ ማሻሻያ', 'requirements' => 'Share your business name, audience, goal and any existing material.', 'requirements_am' => 'የንግድዎን ስም፣ ታዳሚ፣ ግብና ያሉዎትን ሰነዶች ያጋሩ።',
                ]);
                $serviceIds[] = $service->getKey();
            }
            $pack = $this->add('studio-desk-pack', 'The Studio Desk Pack', 'የስቱዲዮ ጠረጴዛ ጥቅል', 'bundle', 'Studio Packs', 54000,
                'A clothbound notebook for your desk and a printable weekly planner for the plans ahead.',
                'ለጠረጴዛዎ በጨርቅ የተሸፈነ ማስታወሻና ለቀጣዩ ሳምንት ሊታተም የሚችል የእቅድ ቅጽ።');
            if ($pack->wasRecentlyCreated) {
                foreach ([$notebook->getKey(), $ids['weekly-planner']] as $id) {
                    DB::table('bundle_items')->insert(['bundle_id' => $pack->getKey(), 'product_id' => $id, 'quantity' => 1]);
                }
            }
            foreach ([['Bole', 'ቦሌ', 8500], ['Kirkos', 'ቂርቆስ', 6500], ['Arada', 'አራዳ', 7000]] as [$name, $am, $fee]) {
                if (! DB::table('delivery_zones')->where('name', $name)->exists()) {
                    DB::table('delivery_zones')->insert(['name' => $name, 'name_am' => $am, 'fee_minor' => $fee, 'active' => true, 'created_at' => now(), 'updated_at' => now()]);
                }
            }
            if (! DB::table('homepage_sections')->exists()) {
                foreach ([['weekly_pack', $pack->getKey()], ['featured', $notebook->getKey()], ['featured', $ids['weekly-planner']], ['featured', $serviceIds[0]], ['recommended', $ids['content-calendar']]] as $position => [$slot, $product]) {
                    DB::table('homepage_sections')->insert(['slot' => $slot, 'product_id' => $product, 'title' => '', 'title_am' => '', 'body' => '', 'body_am' => '', 'position' => $position, 'active' => true, 'created_at' => now(), 'updated_at' => now()]);
                }
            }
            if ($stockWorksheetCreated) {
                DB::table('promotions')->insert(['product_id' => $ids['stock-worksheet'], 'name' => 'Studio opening offer', 'price_minor' => 10000, 'starts_at' => now()->startOfDay(), 'ends_at' => now()->addWeek()->startOfDay(), 'active' => true, 'created_at' => now(), 'updated_at' => now()]);
            }
        });
    }

    private function seedFile(string $disk, int $productId, string $slug, string $name): void
    {
        $path = 'catalog/demo/'.$slug.'.pdf';
        $files = DB::table('digital_files')->where('product_id', $productId);
        $file = (clone $files)->where('path', $path)->first();
        if ($file && (! $file->active || $file->disk !== $disk)) {
            return;
        }
        if (! $file && $files->exists()) {
            return;
        }
        if (! Storage::disk($disk)->exists($path)) {
            $bytes = file_get_contents(database_path('demo/'.$slug.'.pdf'));
            if ($bytes === false || ! Storage::disk($disk)->put($path, $bytes, ['visibility' => 'private'])) {
                throw new \RuntimeException('Could not seed the private catalog PDF.');
            }
        }
        if (! $file) {
            DB::table('digital_files')->insert(['product_id' => $productId, 'disk' => $disk, 'path' => $path, 'name' => $name.'.pdf', 'active' => true, 'created_at' => now(), 'updated_at' => now()]);
        }
    }

    /** @param array<string, string> $details */
    private function add(string $slug, string $name, string $nameAm, string $kind, string $category, int $price, string $desc, string $descAm, array $details = [], int $stock = 0): Product
    {
        return Product::query()->firstOrCreate(['slug' => $slug], fn () => Product::factory()->raw([
            'slug' => $slug, 'name' => $name, 'name_am' => $nameAm, 'kind' => $kind, 'category' => $category,
            'description' => $desc, 'description_am' => $descAm, 'price_minor' => $price, 'stock' => $stock,
            'active' => true, 'image' => $kind === 'digital' ? CatalogImageSeeder::documentPreview($slug) : null, 'details' => $details,
        ]));
    }
}
