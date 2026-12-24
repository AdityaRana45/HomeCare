<?php

namespace Database\Seeders;

use App\Models\Service;
use Illuminate\Database\Seeder;

class ServiceSeeder extends Seeder
{
    /**
     * Seed the initial HomeCare services.
     */
    public function run(): void
    {
        $services = [
            [
                'title' => 'Tap & Pipe Leak Repair',
                'category' => 'Plumbing',
                'location' => 'Downtown, West Zone',
                'price' => 499,
                'duration' => '1 hr',
                'icon' => '🔧',
                'color_class' => 'clay-blue',
                'description' => 'Quickly fix leaking taps, burst pipes, and blocked kitchen sinks.',
            ],
            [
                'title' => 'Bathroom Fitting Installation',
                'category' => 'Plumbing',
                'location' => 'All City Zones',
                'price' => 899,
                'duration' => '2 hrs',
                'icon' => '🚿',
                'color_class' => 'clay-blue',
                'description' => 'Clean installation for showers, faucets, washbasins, and flush tanks.',
            ],
            [
                'title' => 'Switchboard & Wiring Repair',
                'category' => 'Electrical Work',
                'location' => 'Central City, North Zone',
                'price' => 399,
                'duration' => '1 hr',
                'icon' => '⚡',
                'color_class' => 'clay-amber',
                'description' => 'Safe repair for loose switches, sockets, and power trips.',
            ],
            [
                'title' => 'Ceiling Fan & Light Setup',
                'category' => 'Electrical Work',
                'location' => 'All City Zones',
                'price' => 449,
                'duration' => '1 hr',
                'icon' => '💡',
                'color_class' => 'clay-amber',
                'description' => 'Mount and wire ceiling fans, LED lights, and wall lamps safely.',
            ],
            [
                'title' => 'Room Interior Wall Painting',
                'category' => 'Painting',
                'location' => 'North & East Zone',
                'price' => 2499,
                'duration' => '1 day',
                'icon' => '🎨',
                'color_class' => 'clay-purple',
                'description' => 'Smooth wall touch-ups and a fresh 2-coat paint finish.',
            ],
            [
                'title' => 'Full Kitchen Deep Cleaning',
                'category' => 'Home Cleaning',
                'location' => 'All City Zones',
                'price' => 1299,
                'duration' => '3 hrs',
                'icon' => '🧹',
                'color_class' => 'clay-mint',
                'description' => 'Deep clean your stove, chimney, tiles, cabinets, and sink.',
            ],
            [
                'title' => 'Door, Lock & Cabinet Repair',
                'category' => 'Carpentry',
                'location' => 'All City Zones',
                'price' => 549,
                'duration' => '1.5 hrs',
                'icon' => '🔨',
                'color_class' => 'clay-amber',
                'description' => 'Fix jammed doors, cabinet hinges, handles, and wall shelves.',
            ],
            [
                'title' => 'Furniture Assembly & Setup',
                'category' => 'Carpentry',
                'location' => 'Downtown, Central City',
                'price' => 799,
                'duration' => '2 hrs',
                'icon' => '🪑',
                'color_class' => 'clay-amber',
                'description' => 'Assemble beds, wardrobes, study tables, and wooden racks.',
            ],
            [
                'title' => 'Split AC Servicing & Cleaning',
                'category' => 'AC & Appliance Repair',
                'location' => 'All City Zones',
                'price' => 699,
                'duration' => '1.5 hrs',
                'icon' => '❄️',
                'color_class' => 'clay-blue',
                'description' => 'Full AC filter wash, cooling check, and drain pipe cleaning.',
            ],
            [
                'title' => 'Washer & Fridge Repair',
                'category' => 'AC & Appliance Repair',
                'location' => 'North & West Zone',
                'price' => 599,
                'duration' => '1.5 hrs',
                'icon' => '🧺',
                'color_class' => 'clay-blue',
                'description' => 'Fast checkup and repair for cooling, spin, or power problems.',
            ],
            [
                'title' => 'Daily & Family Home Cook',
                'category' => 'Home Cooking',
                'location' => 'Downtown, Central City',
                'price' => 649,
                'duration' => '2 hrs',
                'icon' => '🍳',
                'color_class' => 'clay-purple',
                'description' => 'Fresh, healthy home-style meals cooked cleanly in your kitchen.',
            ],
            [
                'title' => 'Full-Home Pest Control',
                'category' => 'Pest Control',
                'location' => 'All City Zones',
                'price' => 1199,
                'duration' => '2 hrs',
                'icon' => '🛡️',
                'color_class' => 'clay-mint',
                'description' => 'Safe, odorless treatment to keep ants, bugs, and termites away.',
            ],
        ];

        foreach ($services as $item) {
            Service::firstOrCreate(
                ['title' => $item['title']],
                array_merge($item, ['is_active' => true])
            );
        }
    }
}
