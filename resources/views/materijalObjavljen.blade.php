<!DOCTYPE html>
<html lang="sr">
<head>
    <meta charset="UTF-8">
    <title>Materijal je objavljen</title>
</head>
<body style="font-family: sans-serif; line-height: 1.5;">
    <h1 style="font-size: 20px;">Hvala, tvoj materijal je objavljen</h1>
    <p>Fajl „{{ $naziv }}” je pregledan i sada je u arhivu, na predmetu {{ $predmet }}:</p>
    <p><a href="{{ $adresa }}">{{ $adresa }}</a></p>
    <p style="color: #555;">Ako je poslato više fajlova, ostali se pojavljuju na istom mestu čim budu odobreni.</p>
</body>
</html>
