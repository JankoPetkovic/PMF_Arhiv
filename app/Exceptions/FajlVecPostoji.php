<?php

namespace App\Exceptions;

use App\Models\Materijal;
use Illuminate\Http\JsonResponse;
use RuntimeException;

/** Isti fajl je već objavljen na istom predmetu, ili već čeka odobrenje za njega. */
class FajlVecPostoji extends RuntimeException
{
    /** @param Materijal|null $postojeci objavljeni materijal; null kad fajl još čeka odobrenje */
    public function __construct(public readonly ?Materijal $postojeci = null)
    {
        parent::__construct($postojeci
            ? "Ovaj fajl je već u arhivi: „{$postojeci->naziv}“ ({$postojeci->podtipMaterijala->naziv}, {$postojeci->skolska_godina})."
            : 'Ovaj fajl je već poslat i čeka odobrenje.');
    }

    public function render(): JsonResponse
    {
        return response()->json([
            'message' => $this->getMessage(),
            'postojeci' => $this->postojeci?->mesto(),
        ], 409);
    }

    /** Očekivan ishod, ne ide u log. */
    public function report(): bool
    {
        return true;
    }
}
