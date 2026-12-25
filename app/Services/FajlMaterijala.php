<?php

namespace App\Services;

use Closure;
use Illuminate\Http\UploadedFile;

/**
 * Koji fajlovi smeju u arhiv. Ista pravila važe za objavu sa naloga i za slanje na odobrenje.
 * Proveravaju se i sadržaj i ekstenzija: fajl sa sadržajem slike, a nazivom "x.php", server bi izvršio.
 */
class FajlMaterijala
{
    public const EKSTENZIJE = [
        'pdf', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx', 'zip', 'rar', 'txt', 'odt',
        'png', 'jpg', 'jpeg', 'webp', 'heic', 'heif',
    ];

    private const VRSTE = [
        'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/zip', 'application/x-rar', 'application/vnd.rar', 'application/x-rar-compressed',
        'text/plain', 'application/vnd.oasis.opendocument.text',
        'image/png', 'image/jpeg', 'image/webp', 'image/heic', 'image/heif',
    ];

    private const MAKS_MB = 50;

    /** Najveći fajl koji server zaista prima: 50 MB ili manje, ako PHP dozvoljava manje. */
    public static function maksBajtova(): int
    {
        return (int) min(self::MAKS_MB * 1024 * 1024, UploadedFile::getMaxFilesize());
    }

    /** @return list<mixed> pravila validacije za polje `fajl` */
    public static function pravila(): array
    {
        return [
            'file',
            'extensions:' . implode(',', self::EKSTENZIJE),
            'mimetypes:' . implode(',', self::VRSTE),
            'max:' . self::MAKS_MB * 1024,
            function (string $polje, mixed $fajl, Closure $odbij) {
                if ($fajl instanceof UploadedFile && !self::bezbedanNaziv($fajl->getClientOriginalName())) {
                    $odbij('Naziv fajla nije dozvoljen.');
                }
            },
        ];
    }

    /** @return array<string, string> */
    public static function poruke(): array
    {
        $format = 'Ovaj format nije podržan. Dozvoljeni su PDF, DOC, PPT, XLS, ZIP, RAR, TXT, ODT, PNG, JPG, WEBP i HEIC.';
        $velicina = 'Fajl je prevelik. Najviše je ' . intdiv(self::maksBajtova(), 1024 * 1024) . ' MB po fajlu.';

        return [
            'fajl.extensions' => $format,
            'fajl.mimetypes' => 'Fajl je oštećen ili nije u formatu koji mu piše u nazivu.',
            'fajl.max' => $velicina,
            'fajl.uploaded' => $velicina,
        ];
    }

    /**
     * Naziv pod kojim fajl sme da stoji na javnom disku: bez putanje i bez ekstenzija koje server
     * izvršava ili pregledač otvara kao stranicu. "x.php.jpg" se odbija jer ga neki serveri izvršavaju.
     */
    public static function bezbedanNaziv(string $naziv): bool
    {
        return !preg_match('#[/\\\\\x00-\x1f]#', $naziv)
            && !preg_match('/\.(php\d*|phtml|phar|phps|pht|cgi|shtml|htaccess)\s*(\.|$)/i', $naziv)
            && !preg_match('/\.(html?|xhtml|svg)[\s.]*$/i', $naziv);
    }
}
