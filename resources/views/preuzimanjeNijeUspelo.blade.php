<!DOCTYPE html>
<html lang="sr">
<head>
    <meta charset="UTF-8">
    <title>Preuzimanje rasporeda ispita ne uspeva</title>
</head>
<body style="font-family: sans-serif; line-height: 1.5;">
    <h1 style="font-size: 20px;">Preuzimanje rasporeda ispita ne uspeva</h1>
    <p>Sajt preuzima termine ispita{{ $rok ? ' za ' . mb_strtolower($rok) . ' rok' : '' }} sa sajta PMF-a na svakih 6 sati. Poslednja preuzimanja nisu uspela:</p>
    <ul>
        @foreach ($problemi as $problem)
            <li>{{ $problem }}</li>
        @endforeach
    </ul>
    @if ($greske)
        <p>Greške:</p>
        <ul style="font-size: 13px; color: #555;">
            @foreach ($greske as $greska)
                <li style="word-break: break-all;">{{ $greska }}</li>
            @endforeach
        </ul>
    @endif
    <p>Dok se problem ne reši, stranice prikazuju poslednje uspešno preuzete termine.</p>
    <p>Šta proveriti:</p>
    <ul>
        <li>Da li se stranice iz grešaka otvaraju u pregledaču. Ako sajt fakulteta samo ne radi, problem će nestati sam.</li>
        <li>Ako adrese ili izgled stranice rasporeda na sajtu PMF-a jesu promenjeni, treba prilagoditi <code>config/ispitni_rokovi.php</code> (adresa i programi) ili <code>app/Services/RasporedIspita.php</code> (čitanje tabele).</li>
        <li>Ručna provera na serveru: <code>php artisan rokovi:osvezi</code></li>
    </ul>
    <p style="color: #555;">Ova poruka stiže najviše jednom dnevno, dok preuzimanje ne uspe.</p>
</body>
</html>
