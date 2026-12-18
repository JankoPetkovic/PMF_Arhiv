<!DOCTYPE html>
<html lang="sr">
<head>
    <meta charset="UTF-8">
    <title>Unesite novi akademski kalendar</title>
</head>
<body style="font-family: sans-serif; line-height: 1.5;">
    <h1 style="font-size: 20px;">Akademski kalendar uskoro ističe</h1>
    @php $kraj = \Illuminate\Support\Carbon::parse($poslednjiDan); @endphp
    @if ($kraj->isPast())
        <p>Poslednji upisani ispitni rok završio se {{ $kraj->format('j. n. Y.') }}. Kartica „Sledeći ispitni rok” i termini ispita se ne prikazuju dok se ne unese novi kalendar.</p>
    @else
        <p>Poslednji upisani ispitni rok završava se {{ $kraj->format('j. n. Y.') }}. Posle toga sajt neće prikazivati sledeći rok ni termine ispita.</p>
    @endif
    <p>Kada fakultet objavi akademski kalendar za novu školsku godinu, postavite PDF i unesite datume prijave i trajanja rokova:</p>
    <p><a href="{{ $adresa }}">{{ $adresa }}</a></p>
    <p style="color: #555;">Termine ispita sajt i dalje preuzima sam, sa sajta PMF-a. Ova poruka stiže ponovo na {{ config('ispitni_rokovi.podsetnik_ponovo') }} dana dok se kalendar ne unese.</p>
</body>
</html>
