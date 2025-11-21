<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Symfony\Component\Process\Process;
use Illuminate\Support\Facades\Log;
use App\Models\Movimiento;

class ImportController extends Controller
{
    public function upload(Request $request)
    {
        $request->validate([
            'csv_file' => 'required|file|max:102400',
        ]);

        $file = $request->file('csv_file');
        $filename = 'import_' . time() . '.csv';
        
        // 1. LEER CONTENIDO Y CONVERTIR A UTF-8 (Solución a problemas de acentos/codificación bancaria)
        $content = file_get_contents($file->getRealPath());
        
        // Detectar si no es UTF-8 y convertir
        if (!mb_check_encoding($content, 'UTF-8')) {
            $content = mb_convert_encoding($content, 'UTF-8', 'ISO-8859-1, WINDOWS-1252');
        }

        // 2. Guardar archivo limpio en /tmp
        $absolutePath = '/tmp/' . $filename;
        file_put_contents($absolutePath, $content);

        // 3. Invocar a Rust
        $process = new Process(['/usr/local/bin/rust_processor', $absolutePath]);
        
        $process->setEnv([
            'DB_HOST' => config('database.connections.pgsql.host'),
            'DB_PORT' => config('database.connections.pgsql.port'),
            'DB_DATABASE' => config('database.connections.pgsql.database'),
            'DB_USERNAME' => config('database.connections.pgsql.username'),
            'DB_PASSWORD' => config('database.connections.pgsql.password'),
        ]);

        $process->setTimeout(3600);
        $process->run();

        if (!$process->isSuccessful()) {
            Log::error('Rust Error: ' . $process->getErrorOutput());
            @unlink($absolutePath);
            return response()->json([
                'error' => 'Error en el motor',
                'details' => $process->getErrorOutput(), 
                'rust_stdout' => $process->getOutput()
            ], 500);
        }

        @unlink($absolutePath);

        return response()->json([
            'message' => 'Procesamiento finalizado',
            'rust_output' => $process->getOutput()
        ]);
    }

    public function index()
    {
        return Movimiento::orderBy('fecha', 'desc')
                         ->orderBy('hora', 'desc')
                         ->limit(1000)
                         ->get();
    }
}
