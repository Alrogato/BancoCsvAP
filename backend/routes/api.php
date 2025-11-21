<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\ImportController;

// Rutas de la API BancoApp
Route::prefix('v1')->group(function () {
    
    // 1. Health Check
    Route::get('/health', function () {
        return response()->json([
            'status' => 'API Online',
            'timestamp' => now()
        ]);
    });

    // 2. Subida de Archivos (Conecta con Rust)
    Route::post('/importar', [ImportController::class, 'upload']);

    // 3. Lectura de Datos (Conecta con AG Grid)
    Route::get('/movimientos', [ImportController::class, 'index']);
});
