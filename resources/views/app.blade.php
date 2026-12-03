<!DOCTYPE html>
<html lang="id">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="csrf-token" content="{{ csrf_token() }}">
        <meta name="theme-color" content="#F7F6F0">
        @if(request()->is('admin*') || request()->is('checkout*') || request()->is('login') || request()->is('register') || request()->is('account*'))
            <meta name="robots" content="noindex, nofollow">
        @else
            <meta name="robots" content="index, follow">
        @endif

        <title inertia>{{ config('app.name', 'GodSpeed.') }}</title>

        <link rel="preconnect" href="https://fonts.googleapis.com">
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
        <link href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;500;600;700&family=Cinzel:wght@400;500;600;700&family=Tenor+Sans&family=Inter:wght@300;400;500;600&display=swap" rel="stylesheet">

        @routes
        @viteReactRefresh
        @vite(['resources/js/app.tsx', "resources/js/pages/{$page['component']}.tsx"])
        @inertiaHead
    </head>
    <body class="bg-[var(--gs-bg)] text-[var(--gs-ink)] font-sans antialiased selection:bg-[#191919] selection:text-[#F7F6F0]">
        @inertia
    </body>
</html>
