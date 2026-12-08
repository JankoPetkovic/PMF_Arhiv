<?php

// Podaci za stranicu /podrzi. Sve se podešava u .env, ništa nije u kodu.
// Bez ispravnog broja računa stranica prikazuje "uskoro", a stavka menija se ne vidi.
return [
    // Ime i prezime (ili naziv) vlasnika računa, kako ga banka vodi.
    'primalac' => env('DONACIJE_PRIMALAC'),
    // Mesto primaoca, ide u drugi red primaoca u IPS QR kodu (nije obavezno).
    'mesto' => env('DONACIJE_MESTO'),
    // Broj računa, sa crticama ili bez (npr. 160-0000000123456-78).
    'racun' => env('DONACIJE_RACUN'),
    // Svrha uplate, najviše 35 znakova.
    'svrha' => env('DONACIJE_SVRHA', 'Podrška PMF Arhivu'),
    // Godišnji cilj u dinarima; prikupljeno se računa od 1. januara.
    'cilj' => (int) env('DONACIJE_CILJ', 7000),
    // Šifra plaćanja: 289 = transakcije po nalogu građana.
    'sifra_placanja' => env('DONACIJE_SIFRA_PLACANJA', '289'),
];
