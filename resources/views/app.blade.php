<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>PMF-Arhiv</title>
    <link rel="icon" href="{{ asset('images/ikonica.svg') }}" type="image/svg+xml">
    <link rel="apple-touch-icon" href="{{ asset('images/ikonica-180.png') }}">
    <script>
        (function () {
            var tema;
            try { tema = localStorage.getItem('tema'); } catch (e) {}
            // Bez sačuvanog izbora prati se tema uređaja. Postavlja se pre iscrtavanja.
            document.documentElement.dataset.tema = tema
                || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'tamna' : 'svetla');
        })();
    </script>
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Sofia+Sans+Extra+Condensed:wght@700;800&family=Sofia+Sans:wght@400;500;700&display=swap">
    @viteReactRefresh
    @vite(['resources/js/app.jsx'])
</head>
<body>
    @inertia

       
</body>
</html >