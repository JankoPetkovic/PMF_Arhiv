<?php

// Ispitni rokovi PMF Niš.
//
// Datumi rokova (prijava i trajanje) su u bazi, tabela ispitni_kalendar: admin ih unosi na
// /admin/kalendar zajedno sa PDF-om akademskog kalendara. Ovde je ono što se ne menja svake godine.
//
// Kalendar ima tri grupe, po nivou studija i godini predmeta (App\Services\IspitniRok::grupa()):
//   prva_oas    OAS 1. godina
//   prva_mas    MAS 1. i DAS 1. godina (nastava počinje u novembru)
//   starije     OAS 2. i 3., MAS 2., DAS 2. i 3. godina (jedini imaju decembarski rok)
return [
    // Predlog rokova u formi za novu školsku godinu. "idir" je parametar roka na stranici rasporeda.
    'sablon' => [
        ['naziv' => 'Decembarski', 'idir' => 2],
        ['naziv' => 'Januarsko-februarski', 'idir' => 3],
        ['naziv' => 'Aprilski', 'idir' => 5],
        ['naziv' => 'Junski 1', 'idir' => 7],
        ['naziv' => 'Junski 2', 'idir' => 8],
        ['naziv' => 'Septembarski 1', 'idir' => 9],
        ['naziv' => 'Septembarski 2', 'idir' => 10],
        ['naziv' => 'Oktobarski', 'idir' => 11],
    ],

    // Adminima ide mejl kad do kraja poslednjeg upisanog roka ostane ovoliko dana ili manje,
    // pa ponovo na svakih `podsetnik_ponovo` dana dok se ne unese novi kalendar.
    'podsetnik_dana' => 45,
    'podsetnik_ponovo' => 7,

    // Mejl adminima kad preuzimanje rasporeda ne uspe: tek posle ovoliko neuspelih preuzimanja zaredom
    // (jedno preuzimanje = jedan prolaz kroz sve programe, na 6 sati, pa 2 = problem traje bar 6 sati), najviše jednom dnevno.
    'prijava_posle' => 2,
    // Cron preko URL-a (PeriodicniZadaci) osvežava program kad je stariji od ovoliko sati,
    // a program čije preuzimanje nije uspelo pokušava ponovo posle ovoliko minuta.
    'osvezi_sati' => 6,
    'ponovi_minuta' => 30,
    // Nijedan ispit na sajtu je sumnjiv tek kad do početka roka ostane ovoliko dana ili manje.
    'bez_ispita_dana' => 5,

    // Stranica rasporeda jednog programa u jednom roku. Stranica departmana za računarske nauke
    // prikazuje i programe ostalih departmana (sajt gleda samo parametre).
    // Spisak programa svih departmana: https://www.pmf.ni.ac.rs/raspored-ispita/
    'url' => 'https://www.pmf.ni.ac.rs/departman-za-racunarske-nauke-raspored-ispita/'
           . 'departman-za-racunarske-nauke-raspored-ispita-detalji/?idsm=%d&idm=%d&idir=%d&idsg=%d',

    // smer_id iz baze (SmerSeeder) => [idsm, idm] sa sajta. Uparivano po zajedničkim predmetima: smer bez
    // godine u nazivu je akreditacija 2014. Doktorske studije nemaju raspored na sajtu, pa za njih
    // stranica prikazuje samo kalendar (prijava i trajanje roka).
    'programi' => [
        // Biologija i ekologija
        1  => [57, 0],  // Biologija (2014), OAS
        2  => [69, 0],  // Biologija (2021), OAS
        3  => [58, 0],  // Biologija (2014), MAS
        4  => [59, 0],  // Ekologija i zaštita prirode (2014), MAS
        // Geografija i turizam
        10 => [52, 0],  // Geografija (2014), OAS
        11 => [71, 0],  // Geografija (2021), OAS
        12 => [53, 0],  // Geografija (2014), MAS
        13 => [54, 0],  // Turizam (2014), MAS
        // Matematika
        17 => [48, 0],  // Matematika (2014), OAS
        18 => [68, 0],  // Matematika (2021), OAS
        19 => [45, 5],  // Opšta matematika (2014), MAS
        20 => [45, 6],  // Verovatnoća, statistika i finansijska matematika (2014), MAS
        21 => [45, 7],  // Matematički modeli u fizici (2014), MAS
        22 => [76, 19], // Matematika (2021) - Modul Opšta matematika, MAS
        23 => [76, 20], // Matematika (2021) - Modul Profesor matematike, MAS
        24 => [76, 21], // Matematika (2021) - Modul Primenjena matematika, MAS
        25 => [76, 22], // Matematika (2021) - Modul Verovatnoća, statistika i finansijska matematika, MAS
        // Računarske nauke
        28 => [49, 0],  // Računarske nauke (2014), OAS
        29 => [70, 0],  // Računarske nauke (2021), OAS
        30 => [46, 8],  // Razvoj softvera (2014), MAS
        31 => [46, 9],  // Upravljanje informacijama (2014), MAS
        32 => [83, 0],  // Veštačka inteligencija i mašinsko učenje (2021), MAS
        33 => [77, 23], // Računarske nauke (2021) - Modul Razvoj softvera, MAS
        34 => [77, 24], // Računarske nauke (2021) - Modul Upravljanje informacijama, MAS
        // Fizika
        37 => [56, 0],  // Fizika (2014), OAS
        38 => [73, 0],  // Fizika (2021), OAS
        39 => [51, 14], // Opšta fizika (2014), MAS
        40 => [51, 15], // Primenjena fizika (2014), MAS
        41 => [51, 16], // Fizika-informatika (2014), MAS; link na sajtu greškom vodi na idm=15
        42 => [82, 29], // Fizika (2021) - Modul Eksperimentalna i primenjena fizika, MAS
        43 => [82, 30], // Fizika (2021) - Modul Nastava fizike, MAS
        44 => [82, 31], // Fizika (2021) - Modul Teorijska fizika i primene, MAS
        // Hemija
        47 => [55, 0],  // Hemija (2014), OAS
        48 => [72, 0],  // Hemija (2021), OAS
        49 => [47, 10], // Hemija (2014) - Modul Istraživanje i razvoj, MAS
        50 => [47, 11], // Hemija (2014) - Modul Profesor hemije, MAS
        51 => [50, 12], // Primenjena hemija (2014) - Modul Primenjena hemija, MAS
        52 => [50, 13], // Primenjena hemija (2014) - Modul Hemija životne sredine, MAS
        53 => [81, 27], // Hemija (2021) - Modul Profesor hemije, MAS
        54 => [81, 28], // Hemija (2021) - Modul Istraživanje, MAS
        55 => [78, 0],  // Primenjena hemija sa osnovama menadžmenta (2021), MAS
    ],

    // Gde komanda `rokovi:osvezi` čuva preuzete rasporede (disk "local").
    'fajl' => 'ispitni-rokovi.json',
];
