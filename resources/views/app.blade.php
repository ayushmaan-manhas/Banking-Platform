<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" class="dark">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <meta name="theme-color" content="#05060a">
    <meta name="description" content="BankTech: European digital banking. Open a EUR account with an IBAN, send SEPA and SEPA Instant payments, and manage virtual and physical cards.">
    <title>{{ config('app.name') }} · Banking, rebuilt for Europe</title>
    <link rel="icon" href="/favicon.svg" type="image/svg+xml">
    @viteReactRefresh
    @vite(['resources/css/app.css', 'resources/js/main.tsx'])
</head>
<body class="bg-ink-950 text-white antialiased">
    <div id="root"></div>
    <noscript>BankTech needs JavaScript enabled.</noscript>
</body>
</html>
