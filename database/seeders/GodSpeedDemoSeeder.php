<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Collection;
use App\Models\Coupon;
use App\Models\InventoryMovement;
use App\Models\Product;
use App\Models\ProductImage;
use App\Models\ProductVariant;
use App\Models\Promotion;
use App\Models\ShippingRate;
use App\Models\ShippingZone;
use App\Models\SiteSection;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class GodSpeedDemoSeeder extends Seeder
{
    public function run(): void
    {
        $categories = $this->seedCategories();
        $collections = $this->seedCollections();
        $products = $this->seedCatalogProducts($categories, $collections);
        $this->seedShippingZonesAndRates();
        $this->seedPromotionsAndCoupons($products);
        $this->seedSiteSections();
    }

    /** @return array<string, Category> */
    private function seedCategories(): array
    {
        $defs = [
            ['name' => 'Tops', 'slug' => 'tops', 'sort_order' => 1, 'description' => 'Kaos katun berat, kemeja oxford berstruktur, dan atasan harian minimalis.'],
            ['name' => 'Bottoms', 'slug' => 'bottoms', 'sort_order' => 2, 'description' => 'Celana kargo utilitas, denim berpotongan santai, dan celana lebar terstruktur.'],
            ['name' => 'Outerwear', 'slug' => 'outerwear', 'sort_order' => 3, 'description' => 'Jaket kerja kanvas, bomber kulit sintetis, dan luaran musiman berpotongan tegas.'],
            ['name' => 'Accessories', 'slug' => 'accessories', 'sort_order' => 4, 'description' => 'Tas kanvas harian, topi lima panel, beanie rajut, dan tas selempang fungsional.'],
        ];

        $map = [];
        foreach ($defs as $row) {
            $map[$row['name']] = Category::updateOrCreate(
                ['slug' => $row['slug']],
                [
                    'name' => $row['name'],
                    'description' => $row['description'],
                    'sort_order' => $row['sort_order'],
                    'is_active' => true,
                ],
            );
        }

        return $map;
    }

    /** @return array<string, Collection> */
    private function seedCollections(): array
    {
        $defs = [
            [
                'name' => 'New Season',
                'slug' => 'new-season',
                'sort_order' => 1,
                'description' => 'Rilisan musiman GodSpeed. dengan siluet terstruktur dalam palet netral hangat.',
                'banner_image' => 'https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?auto=format&fit=crop&w=1600&q=85',
            ],
            [
                'name' => 'Essentials',
                'slug' => 'essentials',
                'sort_order' => 2,
                'description' => 'Potongan dasar lemari harian dengan bahan katun padat dan jahitan presisi.',
                'banner_image' => 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1600&q=85',
            ],
            [
                'name' => 'Archive Edit',
                'slug' => 'archive-edit',
                'sort_order' => 3,
                'description' => 'Pilihan edisi terbatas dari arsip musim sebelumnya dengan potongan utilitas.',
                'banner_image' => 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=1600&q=85',
            ],
            [
                'name' => 'Sale',
                'slug' => 'sale',
                'sort_order' => 4,
                'description' => 'Potongan harga terbatas pada item terpilih selama periode promo aktif.',
                'banner_image' => 'https://images.unsplash.com/photo-1539533018447-63fcce2678e3?auto=format&fit=crop&w=1600&q=85',
            ],
        ];

        $map = [];
        foreach ($defs as $row) {
            $map[$row['name']] = Collection::updateOrCreate(
                ['slug' => $row['slug']],
                [
                    'name' => $row['name'],
                    'description' => $row['description'],
                    'banner_image' => $row['banner_image'],
                    'sort_order' => $row['sort_order'],
                    'is_active' => true,
                ],
            );
        }

        return $map;
    }

    /**
     * Seed all 18 portfolio catalog items aligned with GODSPEED_DEMO_CATALOG.csv and verified Unsplash URLs.
     *
     * @param  array<string, Category>  $categories
     * @param  array<string, Collection>  $collections
     * @return array<string, Product>
     */
    private function seedCatalogProducts(array $categories, array $collections): array
    {
        $colorHexMap = [
            'Black' => '#191919',
            'Off White' => '#F2EFE7',
            'White' => '#FAFAFA',
            'Charcoal' => '#3A3A38',
            'Faded Brown' => '#6E5A4B',
            'Stone' => '#CFCAC0',
            'Blue' => '#5C7691',
            'Olive' => '#4A5240',
            'Dark Olive' => '#363D2F',
            'Washed Black' => '#2C2C2A',
            'Indigo' => '#2E3B52',
            'Taupe' => '#9E9385',
            'Gray' => '#7A7974',
            'Brown' => '#5E4230',
            'Graphite' => '#45474A',
            'Cream' => '#EAE4D5',
            'Natural' => '#DDD5C4',
            'Sand' => '#C9B99B',
        ];

        // Visually verified Unsplash fashion photography URLs (demo imagery only).
        $catalog = [
            [
                'name' => 'GS Essential Box Tee',
                'category' => 'Tops',
                'price' => 249000,
                'colors' => ['Black', 'Off White'],
                'sizes' => ['S', 'M', 'L', 'XL'],
                'collection' => 'Essentials',
                'label' => 'bestseller',
                'featured' => true,
                'is_new' => false,
                'material' => '100% Combed Cotton 260 GSM, pra-cuci agar susut minimal.',
                'care' => 'Cuci mesin air dingin 30 derajat, balik bagian dalam, jangan gunakan pemutih, jemur mendatar.',
                'size_guide' => "S: Dada 54 cm, Panjang 67 cm\nM: Dada 57 cm, Panjang 70 cm\nL: Dada 60 cm, Panjang 73 cm\nXL: Dada 63 cm, Panjang 75 cm",
                'description' => 'Kaos potongan boxy dengan bahu jatuh halus dan kerah rib padat 2,5 cm. Dirancang untuk siluet bersih yang nyaman dipakai sendiri maupun berlapis.',
                'images' => [
                    ['url' => 'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&w=960&q=85', 'alt' => 'GS Essential Box Tee hitam di gantungan kayu studio', 'credit' => 'Unsplash Demo Photography'],
                    ['url' => 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=960&q=85', 'alt' => 'GS Essential Box Tee varian off white potongan boxy', 'credit' => 'Unsplash Demo Photography'],
                ],
            ],
            [
                'name' => 'GS Washed Heavy Tee',
                'category' => 'Tops',
                'price' => 299000,
                'colors' => ['Charcoal', 'Faded Brown'],
                'sizes' => ['S', 'M', 'L', 'XL'],
                'collection' => 'New Season',
                'label' => 'new',
                'featured' => true,
                'is_new' => true,
                'material' => '100% Heavyweight Cotton 285 GSM dengan proses pigment wash.',
                'care' => 'Cuci terpisah pada pencucian pertama dengan air dingin. Hindari mesin pengering suhu tinggi.',
                'size_guide' => "S: Dada 55 cm, Panjang 68 cm\nM: Dada 58 cm, Panjang 71 cm\nL: Dada 61 cm, Panjang 74 cm\nXL: Dada 64 cm, Panjang 76 cm",
                'description' => 'Kaos berbobot padat dengan tekstur lembut hasil pencucian pigmen. Menghasilkan karakter warna pudar alami yang semakin matang seiring pemakaian.',
                'images' => [
                    ['url' => 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=960&q=85', 'alt' => 'GS Washed Heavy Tee katun berat warna washed netral', 'credit' => 'Unsplash Demo Photography'],
                    ['url' => 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=960&q=85', 'alt' => 'GS Washed Heavy Tee detail kain katun gelap', 'credit' => 'Unsplash Demo Photography'],
                ],
            ],
            [
                'name' => 'GS Layered Longsleeve',
                'category' => 'Tops',
                'price' => 349000,
                'colors' => ['Black', 'Stone'],
                'sizes' => ['S', 'M', 'L', 'XL'],
                'collection' => 'New Season',
                'label' => null,
                'featured' => false,
                'is_new' => true,
                'material' => '100% Cotton Jersey 240 GSM dengan manset rib ganda.',
                'care' => 'Cuci air dingin, setrika suhu sedang pada bagian dalam.',
                'size_guide' => "S: Dada 54 cm, Panjang 69 cm, Lengan 61 cm\nM: Dada 57 cm, Panjang 72 cm, Lengan 62 cm\nL: Dada 60 cm, Panjang 74 cm, Lengan 64 cm\nXL: Dada 63 cm, Panjang 76 cm, Lengan 65 cm",
                'description' => 'Atasan lengan panjang berpotongan rileks dengan keliman berlayer halus untuk keseimbangan proporsi di bawah luaran jaket kerja atau rompi.',
                'images' => [
                    ['url' => 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=960&q=85', 'alt' => 'GS Layered Longsleeve warna stone flatlay studio', 'credit' => 'Unsplash Demo Photography'],
                    ['url' => 'https://images.unsplash.com/photo-1507680434567-5739c80be1ac?auto=format&fit=crop&w=960&q=85', 'alt' => 'GS Layered Longsleeve dipadukan dengan luaran gelap', 'credit' => 'Unsplash Demo Photography'],
                ],
            ],
            [
                'name' => 'GS Ribbed Tank',
                'category' => 'Tops',
                'price' => 199000,
                'colors' => ['White', 'Black'],
                'sizes' => ['S', 'M', 'L'],
                'collection' => 'Essentials',
                'label' => null,
                'featured' => false,
                'is_new' => false,
                'material' => '95% Cotton Rib 2x2, 5% Elastane 230 GSM.',
                'care' => 'Cuci dingin siklus lembut, jemur teduh.',
                'size_guide' => "S: Dada 42 cm, Panjang 64 cm\nM: Dada 45 cm, Panjang 66 cm\nL: Dada 48 cm, Panjang 68 cm",
                'description' => 'Tank top rib elastis berpotongan presisi dengan kerah bundar agak tinggi. Stabil menahan bentuk sepanjang hari sebagai lapisan dasar maupun atasan utama.',
                'images' => [
                    ['url' => 'https://images.unsplash.com/photo-1586790170083-2f9ceadc732d?auto=format&fit=crop&w=960&q=85', 'alt' => 'GS Ribbed Tank putih minimalis di studio netral', 'credit' => 'Unsplash Demo Photography'],
                    ['url' => 'https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&w=960&q=85', 'alt' => 'Koleksi dasar katun netral GodSpeed', 'credit' => 'Unsplash Demo Photography'],
                ],
            ],
            [
                'name' => 'GS Oversized Oxford Shirt',
                'category' => 'Tops',
                'price' => 429000,
                'colors' => ['White', 'Blue'],
                'sizes' => ['S', 'M', 'L', 'XL'],
                'collection' => 'New Season',
                'label' => 'new',
                'featured' => true,
                'is_new' => true,
                'material' => '100% Brushed Cotton Oxford 195 GSM dengan kancing resin matte.',
                'care' => 'Cuci dingin, gantung saat setengah kering, setrika uap suhu sedang.',
                'size_guide' => "S: Dada 58 cm, Panjang 74 cm\nM: Dada 61 cm, Panjang 76 cm\nL: Dada 64 cm, Panjang 78 cm\nXL: Dada 67 cm, Panjang 80 cm",
                'description' => 'Kemeja oxford longgar dengan saku dada tunggal dan lipatan punggung box pleat. Memberi struktur rapi tanpa kesan kaku.',
                'images' => [
                    ['url' => 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=960&q=85', 'alt' => 'GS Oversized Oxford Shirt biru muda berkerah di studio', 'credit' => 'Unsplash Demo Photography'],
                    ['url' => 'https://images.unsplash.com/photo-1525507119028-ed4c629a60a3?auto=format&fit=crop&w=960&q=85', 'alt' => 'GS Oversized Oxford Shirt putih terlipat dengan denim', 'credit' => 'Unsplash Demo Photography'],
                ],
            ],
            [
                'name' => 'GS Utility Cargo Pants',
                'category' => 'Bottoms',
                'price' => 589000,
                'colors' => ['Black', 'Olive'],
                'sizes' => ['S', 'M', 'L', 'XL'],
                'collection' => 'Essentials',
                'label' => 'bestseller',
                'featured' => true,
                'is_new' => false,
                'material' => '100% Cotton Ripstop 290 GSM dengan tali serut keliman.',
                'care' => 'Cuci mesin air dingin, balik sisi dalam, jangan keringkan dengan panas tinggi.',
                'size_guide' => "S: Pinggang 76 cm, Panjang 101 cm\nM: Pinggang 81 cm, Panjang 103 cm\nL: Pinggang 86 cm, Panjang 105 cm\nXL: Pinggang 91 cm, Panjang 106 cm",
                'description' => 'Celana kargo siluet lurus dengan kantong samping tersembunyi dan lipatan lutut artikulasi untuk kebebasan bergerak.',
                'images' => [
                    ['url' => 'https://images.unsplash.com/photo-1548883354-7622d03aca27?auto=format&fit=crop&w=960&q=85', 'alt' => 'GS Utility Cargo Pants hitam dengan detail jahitan lutut', 'credit' => 'Unsplash Demo Photography'],
                    ['url' => 'https://images.unsplash.com/photo-1544441893-675973e31985?auto=format&fit=crop&w=960&q=85', 'alt' => 'GS Utility Cargo Pants dipadukan setelan monokrom', 'credit' => 'Unsplash Demo Photography'],
                ],
            ],
            [
                'name' => 'GS Relaxed Denim',
                'category' => 'Bottoms',
                'price' => 649000,
                'colors' => ['Washed Black', 'Indigo'],
                'sizes' => ['28', '30', '32', '34'],
                'collection' => 'Archive Edit',
                'label' => null,
                'featured' => false,
                'is_new' => false,
                'material' => '100% Cotton Twill Denim 13.5 oz non-stretch.',
                'care' => 'Cuci jarang dengan air dingin dan deterjen lembut; keringkan alami tanpa pemutih.',
                'size_guide' => "28: Pinggang 74 cm, Panjang 102 cm\n30: Pinggang 79 cm, Panjang 104 cm\n32: Pinggang 84 cm, Panjang 105 cm\n34: Pinggang 89 cm, Panjang 107 cm",
                'description' => 'Denim berpotongan lebar lurus dari pinggul hingga mata kaki menggunakan kain 13.5 oz yang jatuh tegak.',
                'images' => [
                    ['url' => 'https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=960&q=85', 'alt' => 'GS Relaxed Denim tumpukan washed black dan indigo', 'credit' => 'Unsplash Demo Photography'],
                    ['url' => 'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=960&q=85', 'alt' => 'GS Relaxed Denim siluet kaki lurus gelap', 'credit' => 'Unsplash Demo Photography'],
                ],
            ],
            [
                'name' => 'GS Tailored Wide Trouser',
                'category' => 'Bottoms',
                'price' => 599000,
                'colors' => ['Black', 'Taupe'],
                'sizes' => ['S', 'M', 'L'],
                'collection' => 'New Season',
                'label' => 'new',
                'featured' => true,
                'is_new' => true,
                'material' => '68% Polyester, 29% Viscose, 3% Elastane drape twill.',
                'care' => 'Dry clean disarankan atau cuci dingin lembut dengan kantong cucian.',
                'size_guide' => "S: Pinggang 75 cm, Panjang 103 cm, Bukaan Kaki 25 cm\nM: Pinggang 80 cm, Panjang 105 cm, Bukaan Kaki 26 cm\nL: Pinggang 85 cm, Panjang 107 cm, Bukaan Kaki 27 cm",
                'description' => 'Celana panjang lebar dengan dua lipatan depan dan garis setrika tajam. Jatuh rapi di atas sepatu datar maupun boots.',
                'images' => [
                    ['url' => 'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=960&q=85', 'alt' => 'GS Tailored Wide Trouser hitam potongan terstruktur', 'credit' => 'Unsplash Demo Photography'],
                    ['url' => 'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=960&q=85', 'alt' => 'GS Tailored Wide Trouser varian taupe netral', 'credit' => 'Unsplash Demo Photography'],
                ],
            ],
            [
                'name' => 'GS Carpenter Shorts',
                'category' => 'Bottoms',
                'price' => 399000,
                'colors' => ['Stone', 'Charcoal'],
                'sizes' => ['S', 'M', 'L'],
                'collection' => 'Essentials',
                'label' => null,
                'featured' => false,
                'is_new' => false,
                'material' => '100% Cotton Duck Canvas 310 GSM.',
                'care' => 'Cuci mesin air dingin, jemur di tempat teduh.',
                'size_guide' => "S: Pinggang 76 cm, Panjang 48 cm\nM: Pinggang 81 cm, Panjang 50 cm\nL: Pinggang 86 cm, Panjang 52 cm",
                'description' => 'Celana pendek kanvas di atas lutut dengan saku utilitas samping dan jahitan tiga jarum bergaya workwear bersih.',
                'images' => [
                    ['url' => 'https://images.unsplash.com/photo-1591195853828-11db59a44f6b?auto=format&fit=crop&w=960&q=85', 'alt' => 'GS Carpenter Shorts potongan santai di studio', 'credit' => 'Unsplash Demo Photography'],
                    ['url' => 'https://images.unsplash.com/photo-1544441893-675973e31985?auto=format&fit=crop&w=960&q=85', 'alt' => 'Paduan bawahan kasual netral GodSpeed', 'credit' => 'Unsplash Demo Photography'],
                ],
            ],
            [
                'name' => 'GS Nylon Track Pants',
                'category' => 'Bottoms',
                'price' => 499000,
                'colors' => ['Black', 'Gray'],
                'sizes' => ['S', 'M', 'L'],
                'collection' => 'Archive Edit',
                'label' => null,
                'featured' => false,
                'is_new' => false,
                'material' => '100% Crinkle Matte Nylon dengan furing mesh ringan.',
                'care' => 'Cuci dingin, jangan disetrika langsung, keringkan dengan cara digantung.',
                'size_guide' => "S: Pinggang 72-82 cm, Panjang 100 cm\nM: Pinggang 77-87 cm, Panjang 102 cm\nL: Pinggang 82-92 cm, Panjang 104 cm",
                'description' => 'Celana nilon bertekstur matte dengan pinggang elastis tersembunyi dan stopper keliman untuk penyesuaian siluet.',
                'images' => [
                    ['url' => 'https://images.unsplash.com/photo-1506629082955-511b1aa562c8?auto=format&fit=crop&w=960&q=85', 'alt' => 'GS Nylon Track Pants pinggang elastis abu-abu', 'credit' => 'Unsplash Demo Photography'],
                    ['url' => 'https://images.unsplash.com/photo-1544441893-675973e31985?auto=format&fit=crop&w=960&q=85', 'alt' => 'GS Nylon Track Pants gaya kasual harian', 'credit' => 'Unsplash Demo Photography'],
                ],
            ],
            [
                'name' => 'GS Leather-Look Bomber',
                'category' => 'Outerwear',
                'price' => 899000,
                'colors' => ['Black', 'Brown'],
                'sizes' => ['M', 'L', 'XL'],
                'collection' => 'Archive Edit',
                'label' => 'sale',
                'featured' => true,
                'is_new' => false,
                'material' => 'Matte Vegan Leather PU premium dengan lapisan dalam twill satin.',
                'care' => 'Bersihkan dengan kain lembap lembut. Jangan dicuci mesin atau disetrika.',
                'size_guide' => "M: Dada 61 cm, Panjang 65 cm\nL: Dada 64 cm, Panjang 67 cm\nXL: Dada 67 cm, Panjang 69 cm",
                'description' => 'Jaket bomber berstruktur dengan bahu tegas, ritsleting logam dua arah, dan saku dalam tersembunyi.',
                'images' => [
                    ['url' => 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=960&q=85', 'alt' => 'GS Leather-Look Bomber hitam matte di permukaan studio', 'credit' => 'Unsplash Demo Photography'],
                    ['url' => 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=960&q=85', 'alt' => 'GS Leather-Look Bomber varian cokelat di gantungan', 'credit' => 'Unsplash Demo Photography'],
                ],
            ],
            [
                'name' => 'GS Structured Work Jacket',
                'category' => 'Outerwear',
                'price' => 799000,
                'colors' => ['Dark Olive', 'Black'],
                'sizes' => ['S', 'M', 'L', 'XL'],
                'collection' => 'New Season',
                'label' => 'new',
                'featured' => true,
                'is_new' => true,
                'material' => '100% Heavy Cotton Canvas 380 GSM dengan kerah terstruktur.',
                'care' => 'Cuci dingin siklus singkat atau spot clean untuk menjaga kekakuan kanvas.',
                'size_guide' => "S: Dada 58 cm, Panjang 68 cm\nM: Dada 61 cm, Panjang 70 cm\nL: Dada 64 cm, Panjang 72 cm\nXL: Dada 67 cm, Panjang 74 cm",
                'description' => 'Jaket kerja kanvas berat dengan empat kantong fungsional depan dan potongan boxy yang proporsional.',
                'images' => [
                    ['url' => 'https://images.unsplash.com/photo-1544022613-e87ca75a784a?auto=format&fit=crop&w=960&q=85', 'alt' => 'GS Structured Work Jacket zaitun gelap di studio beton', 'credit' => 'Unsplash Demo Photography'],
                    ['url' => 'https://images.unsplash.com/photo-1507680434567-5739c80be1ac?auto=format&fit=crop&w=960&q=85', 'alt' => 'GS Structured Work Jacket varian hitam berlapis', 'credit' => 'Unsplash Demo Photography'],
                ],
            ],
            [
                'name' => 'GS Zip Hoodie',
                'category' => 'Outerwear',
                'price' => 629000,
                'colors' => ['Graphite', 'Cream'],
                'sizes' => ['S', 'M', 'L', 'XL'],
                'collection' => 'Essentials',
                'label' => null,
                'featured' => false,
                'is_new' => false,
                'material' => '100% French Terry Cotton 420 GSM, kapucon lapis ganda tanpa tali.',
                'care' => 'Cuci air dingin dalam keadaan tertutup ritsleting, jemur mendatar.',
                'size_guide' => "S: Dada 59 cm, Panjang 65 cm\nM: Dada 62 cm, Panjang 68 cm\nL: Dada 65 cm, Panjang 70 cm\nXL: Dada 68 cm, Panjang 72 cm",
                'description' => 'Hoodie ritsleting dua arah berbahan French Terry padat dengan bahu turun dan rib pergelangan tangan kokoh.',
                'images' => [
                    ['url' => 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=960&q=85', 'alt' => 'GS Zip Hoodie abu-abu graphite potongan santai', 'credit' => 'Unsplash Demo Photography'],
                    ['url' => 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=960&q=85', 'alt' => 'GS Zip Hoodie varian krem netral', 'credit' => 'Unsplash Demo Photography'],
                ],
            ],
            [
                'name' => 'GS Coach Jacket',
                'category' => 'Outerwear',
                'price' => 749000,
                'colors' => ['Black', 'Stone'],
                'sizes' => ['M', 'L', 'XL'],
                'collection' => 'Archive Edit',
                'label' => null,
                'featured' => false,
                'is_new' => false,
                'material' => 'Water-repellent Nylon Twill 180 GSM dengan lapisan dalam katun tipis.',
                'care' => 'Lap lembap atau cuci tangan air dingin, jangan gunakan pelembut kain.',
                'size_guide' => "M: Dada 62 cm, Panjang 71 cm\nL: Dada 65 cm, Panjang 73 cm\nXL: Dada 68 cm, Panjang 75 cm",
                'description' => 'Jaket coach ringan tahan gerimis dengan kancing tekan matte tersembunyi dan kerah runcing bersih.',
                'images' => [
                    ['url' => 'https://images.unsplash.com/photo-1507680434567-5739c80be1ac?auto=format&fit=crop&w=960&q=85', 'alt' => 'GS Coach Jacket hitam minimalis di atas kemeja krem', 'credit' => 'Unsplash Demo Photography'],
                    ['url' => 'https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?auto=format&fit=crop&w=960&q=85', 'alt' => 'Pilihan luaran arsip GodSpeed di rak studio', 'credit' => 'Unsplash Demo Photography'],
                ],
            ],
            [
                'name' => 'GS Canvas Tote',
                'category' => 'Accessories',
                'price' => 189000,
                'colors' => ['Natural', 'Black'],
                'sizes' => ['One Size'],
                'collection' => 'Essentials',
                'label' => null,
                'featured' => false,
                'is_new' => false,
                'material' => '100% Heavy Unbleached Cotton Canvas 16 oz.',
                'care' => 'Cuci lokal dengan sikat lembut dan air dingin, keringkan alami.',
                'size_guide' => 'Dimensi: Tinggi 41 cm x Lebar 38 cm x Gusset 12 cm. Muat laptop hingga 16 inci.',
                'description' => 'Tas jinjing harian dari kanvas 16 oz kokoh dengan saku slip bagian dalam dan jahitan penguat silang pada tali bahu.',
                'images' => [
                    ['url' => 'https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=960&q=85', 'alt' => 'GS Canvas Tote tekstur anyaman netral studio', 'credit' => 'Unsplash Demo Photography'],
                    ['url' => 'https://images.unsplash.com/photo-1516762689617-e1cffcef479d?auto=format&fit=crop&w=960&q=85', 'alt' => 'GS Canvas Tote pelengkap setelan netral', 'credit' => 'Unsplash Demo Photography'],
                ],
            ],
            [
                'name' => 'GS Five-Panel Cap',
                'category' => 'Accessories',
                'price' => 229000,
                'colors' => ['Black', 'Stone'],
                'sizes' => ['One Size'],
                'collection' => 'Essentials',
                'label' => 'bestseller',
                'featured' => true,
                'is_new' => false,
                'material' => '100% Brushed Cotton Twill dengan gesper logam belakang.',
                'care' => 'Bersihkan noda dengan kain lembap, jangan dicuci mesin.',
                'size_guide' => 'Lingkar kepala dapat disesuaikan 55 cm hingga 61 cm.',
                'description' => 'Topi lima panel berprofil rendah tanpa struktur kaku, dilengkapi pengatur tali kain belakang yang rapi.',
                'images' => [
                    ['url' => 'https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=960&q=85', 'alt' => 'GS Five-Panel Cap warna stone di permukaan bersih', 'credit' => 'Unsplash Demo Photography'],
                ],
            ],
            [
                'name' => 'GS Ribbed Beanie',
                'category' => 'Accessories',
                'price' => 169000,
                'colors' => ['Black', 'Sand'],
                'sizes' => ['One Size'],
                'collection' => 'Archive Edit',
                'label' => null,
                'featured' => false,
                'is_new' => false,
                'material' => '70% Cotton, 30% Recycled Wool rajutan rib padat.',
                'care' => 'Cuci tangan air dingin, peras perlahan, jemur mendatar.',
                'size_guide' => 'One Size, lipatan manset dapat diatur tinggi rendahnya.',
                'description' => 'Beanie rajutan rib medium dengan siluet pendek pas kepala, hangat namun tetap ringan untuk iklim tropis ber-AC maupun perjalanan.',
                'images' => [
                    ['url' => 'https://images.unsplash.com/photo-1576871337632-b9aef4c17ab9?auto=format&fit=crop&w=960&q=85', 'alt' => 'GS Ribbed Beanie rajutan hitam dan sand flatlay', 'credit' => 'Unsplash Demo Photography'],
                ],
            ],
            [
                'name' => 'GS Crossbody Utility Bag',
                'category' => 'Accessories',
                'price' => 349000,
                'colors' => ['Black', 'Gray'],
                'sizes' => ['One Size'],
                'collection' => 'New Season',
                'label' => null,
                'featured' => false,
                'is_new' => true,
                'material' => 'Ballistic Matte Nylon 600D tahan cipratan dengan ritsleting YKK.',
                'care' => 'Lap dengan kain lembap dan sabun ringan.',
                'size_guide' => 'Dimensi: Lebar 28 cm x Tinggi 21 cm x Kedalaman 9 cm. Tali bahu 75-130 cm.',
                'description' => 'Tas selempang utilitas berkompartemen utama luas, dua saku akses cepat depan, dan pengait lepas cepat.',
                'images' => [
                    ['url' => 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=960&q=85', 'alt' => 'GS Crossbody Utility Bag gelap minimalis di studio', 'credit' => 'Unsplash Demo Photography'],
                    ['url' => 'https://images.unsplash.com/photo-1547949003-9792a18a2601?auto=format&fit=crop&w=960&q=85', 'alt' => 'GS Crossbody Utility Bag detail kantong utilitas', 'credit' => 'Unsplash Demo Photography'],
                ],
            ],
        ];

        $productMap = [];

        foreach ($catalog as $index => $item) {
            $slug = Str::slug($item['name']);
            $product = Product::updateOrCreate(
                ['slug' => $slug],
                [
                    'category_id' => $categories[$item['category']]->id,
                    'name' => $item['name'],
                    'description' => $item['description'],
                    'material' => $item['material'],
                    'care_text' => $item['care'],
                    'size_guide' => $item['size_guide'],
                    'base_price' => $item['price'],
                    'compare_at_price' => $item['label'] === 'sale' ? $item['price'] : null,
                    'label' => $item['label'],
                    'status' => 'active',
                    'is_featured' => $item['featured'],
                    'is_new' => $item['is_new'],
                    'seo_title' => $item['name'].' | GodSpeed.',
                    'seo_description' => Str::limit($item['description'], 155),
                ],
            );

            $collectionIds = [$collections[$item['collection']]->id];
            if ($item['label'] === 'sale') {
                $collectionIds[] = $collections['Sale']->id;
            }
            $product->collections()->syncWithoutDetaching(
                collect($collectionIds)->mapWithKeys(fn ($cid) => [$cid => ['sort_order' => $index + 1]])->all()
            );

            if ($product->images()->count() === 0) {
                foreach ($item['images'] as $imgIdx => $img) {
                    ProductImage::create([
                        'product_id' => $product->id,
                        'image_url' => $img['url'],
                        'alt_text' => $img['alt'],
                        'sort_order' => $imgIdx,
                        'is_primary' => $imgIdx === 0,
                        'source_type' => 'unsplash',
                        'source_credit' => $img['credit'],
                    ]);
                }
            }

            $prefix = strtoupper(Str::of($item['name'])->replace('GS ', '')->slug('')->substr(0, 6));
            foreach ($item['colors'] as $color) {
                $colorCode = strtoupper(Str::of($color)->slug('')->substr(0, 3));
                foreach ($item['sizes'] as $size) {
                    $sizeCode = strtoupper(str_replace(' ', '', $size));
                    $sku = sprintf('GS-%s-%s-%s', $prefix, $colorCode, $sizeCode);

                    $variant = ProductVariant::firstOrCreate(
                        ['product_id' => $product->id, 'size' => $size, 'color' => $color],
                        [
                            'sku' => $sku,
                            'color_hex' => $colorHexMap[$color] ?? '#191919',
                            'price_override' => null,
                            'weight_grams' => $item['category'] === 'Outerwear' ? 750 : ($item['category'] === 'Accessories' ? 250 : 420),
                            'stock_on_hand' => 8,
                            'stock_reserved' => 0,
                            'is_active' => true,
                        ],
                    );

                    if ($variant->wasRecentlyCreated) {
                        InventoryMovement::create([
                            'product_variant_id' => $variant->id,
                            'quantity_delta' => 8,
                            'movement_type' => 'initial_seed',
                            'reference_type' => Product::class,
                            'reference_id' => $product->id,
                            'reason' => 'Stok awal katalog demo portofolio GodSpeed.',
                        ]);
                    }
                }
            }

            $productMap[$slug] = $product;
        }

        return $productMap;
    }

    private function seedShippingZonesAndRates(): void
    {
        $zones = [
            [
                'name' => 'Jabodetabek',
                'regions' => ['DKI Jakarta', 'Banten', 'Jawa Barat (Bodebek)'],
                'rates' => [
                    ['name' => 'Reguler Jabodetabek (Tarif Manual)', 'amount' => 18000, 'min' => 1, 'max' => 2],
                    ['name' => 'Prioritas Jabodetabek (Tarif Manual)', 'amount' => 32000, 'min' => 1, 'max' => 1],
                ],
            ],
            [
                'name' => 'Pulau Jawa & Bali',
                'regions' => ['Jawa Barat', 'Jawa Tengah', 'DI Yogyakarta', 'Jawa Timur', 'Bali'],
                'rates' => [
                    ['name' => 'Reguler Jawa & Bali (Tarif Manual)', 'amount' => 28000, 'min' => 2, 'max' => 4],
                    ['name' => 'Ekspres Jawa & Bali (Tarif Manual)', 'amount' => 45000, 'min' => 1, 'max' => 2],
                ],
            ],
            [
                'name' => 'Luar Jawa (Sumatera, Kalimantan, Sulawesi, Lainnya)',
                'regions' => ['Sumatera', 'Kalimantan', 'Sulawesi', 'Nusa Tenggara', 'Maluku', 'Papua'],
                'rates' => [
                    ['name' => 'Reguler Nasional (Tarif Manual)', 'amount' => 48000, 'min' => 4, 'max' => 7],
                ],
            ],
        ];

        foreach ($zones as $z) {
            $zone = ShippingZone::updateOrCreate(
                ['name' => $z['name']],
                ['regions_json' => $z['regions'], 'is_active' => true],
            );

            foreach ($z['rates'] as $rate) {
                ShippingRate::updateOrCreate(
                    ['shipping_zone_id' => $zone->id, 'name' => $rate['name']],
                    [
                        'amount' => $rate['amount'],
                        'estimated_days_min' => $rate['min'],
                        'estimated_days_max' => $rate['max'],
                        'is_active' => true,
                    ],
                );
            }
        }
    }

    /** @param array<string, Product> $products */
    private function seedPromotionsAndCoupons(array $products): void
    {
        $flash = Promotion::updateOrCreate(
            ['slug' => 'archive-flash-edit'],
            [
                'name' => 'Archive Flash Edit',
                'kind' => 'flash',
                'banner_text' => 'ARCHIVE FLASH EDIT: Potongan 20% untuk luaran dan arsip terpilih selama periode aktif.',
                'discount_type' => 'percent',
                'discount_value' => 20,
                'priority' => 20,
                'starts_at' => now()->subHours(2),
                'ends_at' => now()->addDays(5),
                'is_active' => true,
                'usage_cap' => 200,
            ],
        );

        $saleSlugs = ['gs-leather-look-bomber', 'gs-coach-jacket', 'gs-nylon-track-pants', 'gs-ribbed-beanie'];
        $saleIds = collect($saleSlugs)
            ->map(fn ($s) => $products[$s]->id ?? null)
            ->filter()
            ->values()
            ->all();

        if ($saleIds !== []) {
            $flash->products()->sync($saleIds);
            $saleCollection = Collection::query()->where('slug', 'sale')->first();
            if ($saleCollection) {
                $saleCollection->products()->syncWithoutDetaching($saleIds);
            }
        }

        Coupon::updateOrCreate(
            ['code' => 'GSWELCOME10'],
            [
                'description' => 'Diskon 10% (maksimal Rp 100.000) untuk item harga normal dengan minimum belanja Rp 300.000.',
                'type' => 'percent',
                'amount' => 10,
                'min_spend' => 300000,
                'max_discount' => 100000,
                'usage_limit' => 500,
                'per_user_limit' => 2,
                'starts_at' => now()->subDay(),
                'ends_at' => now()->addMonths(3),
                'is_active' => true,
            ],
        );

        Coupon::updateOrCreate(
            ['code' => 'GSFLAT50K'],
            [
                'description' => 'Potongan langsung Rp 50.000 untuk item harga normal dengan minimum belanja Rp 500.000.',
                'type' => 'fixed',
                'amount' => 50000,
                'min_spend' => 500000,
                'max_discount' => 50000,
                'usage_limit' => 200,
                'per_user_limit' => 1,
                'starts_at' => now()->subDay(),
                'ends_at' => now()->addMonths(3),
                'is_active' => true,
            ],
        );
    }

    private function seedSiteSections(): void
    {
        $sections = [
            [
                'key' => 'announcement_bar',
                'title' => 'NEW SEASON DROP 01 TERSEDIA SEKARANG | MODE DEMO PORTOFOLIO & DOKU SANDBOX',
                'subtitle' => null,
                'body' => null,
                'cta_label' => 'LIHAT KOLEKSI',
                'cta_url' => '/collections/new-season',
                'sort_order' => 1,
                'is_active' => true,
            ],
            [
                'key' => 'home_hero',
                'title' => 'GODSPEED',
                'subtitle' => 'Siluet harian berstruktur dari bahan katun padat, kanvas kerja, dan palet gading netral.',
                'body' => 'Ready-to-wear edisi terbatas dirancang di Jakarta untuk pemakaian harian tanpa ornamen berlebih.',
                'image_url' => '/images/hero-editorial-motion.jpg',
                'mobile_image_url' => '/images/hero-editorial-motion.jpg',
                'cta_label' => 'SHOP THE COLLECTION',
                'cta_url' => '/collections/new-season',
                'meta_json' => ['photo_credit' => 'GodSpeed. Editorial Motion Campaign'],
                'sort_order' => 2,
                'is_active' => true,
            ],
            [
                'key' => 'home_lookbook',
                'title' => 'THE EDIT / SILUET TENANG',
                'subtitle' => 'Proporsi terukur antara outerwear berstruktur dan bawahan lebar.',
                'body' => 'Setiap potongan dalam arsip GodSpeed. difokuskan pada jatuhnya kain, gramasi bahan, serta fleksibilitas untuk dipadukan lintas musim.',
                'image_url' => 'https://images.unsplash.com/photo-1539533018447-63fcce2678e3?auto=format&fit=crop&w=1400&q=85',
                'mobile_image_url' => 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=960&q=85',
                'cta_label' => 'JELAJAHI ARCHIVE EDIT',
                'cta_url' => '/collections/archive-edit',
                'meta_json' => [
                    'secondary_image_url' => 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=1200&q=85',
                    'secondary_alt' => 'Rak koleksi tekstil netral studio GodSpeed.',
                    'photo_credit' => 'Unsplash Demo Photography',
                ],
                'sort_order' => 3,
                'is_active' => true,
            ],
        ];

        foreach ($sections as $section) {
            SiteSection::updateOrCreate(['key' => $section['key']], $section);
        }
    }
}
