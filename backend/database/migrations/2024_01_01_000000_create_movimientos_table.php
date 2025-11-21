<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Definición de la tabla de Movimientos Bancarios.
     * Optimizada para millones de registros.
     */
    public function up(): void
    {
        Schema::create('movimientos', function (Blueprint $table) {
            $table->id(); // BigInt auto-incremental
            
            // Fechas y Tiempos
            $table->date('fecha')->index(); // Indexado para reportes por rango
            $table->time('hora');
            
            // Datos del Cliente
            $table->string('cedula_rif', 20)->index(); // Indexado para buscar cliente rápido
            $table->string('telefono_origen', 20)->nullable();
            $table->string('telefono_destino', 20)->nullable();
            
            // Identificadores Bancarios
            $table->bigInteger('referencia_ubii')->unique(); // UNIQUE para evitar duplicados
            $table->string('referencia_banco', 50)->nullable()->index();
            $table->string('trace', 50)->nullable();
            
            // Datos Financieros (DECIMAL es obligatorio para dinero, nunca FLOAT)
            $table->decimal('monto', 14, 2); // Soporta hasta 999 Billones
            $table->decimal('saldo', 14, 2)->nullable();
            $table->string('moneda', 3)->default('VES'); // Código ISO 4217
            
            // Metadatos
            $table->string('concepto', 255)->nullable();
            $table->string('entidad_financiera', 100)->nullable();
            
            // Control de Estado (Vital para conciliación)
            $table->string('status', 20)->default('pending')->index(); 
            // pending, processed, failed, reconciled
            
            $table->timestamps(); // created_at, updated_at
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('movimientos');
    }
};

