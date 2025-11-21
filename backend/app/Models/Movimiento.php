<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Movimiento extends Model
{
    // La tabla que creamos en la migración
    protected $table = 'movimientos';

    protected $fillable = [
        'fecha', 'hora', 'telefono_origen', 'telefono_destino',
        'cedula_rif', 'referencia_ubii', 'trace', 'concepto',
        'monto', 'saldo', 'moneda', 'entidad_financiera',
        'referencia_banco', 'status'
    ];

    // Casting para que los datos salgan con el tipo correcto en el JSON
    protected $casts = [
        'fecha' => 'date:Y-m-d',
        'monto' => 'decimal:2',
        'saldo' => 'decimal:2',
        'referencia_ubii' => 'integer',
    ];
}
