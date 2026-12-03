<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\URL;

class UploadController extends Controller
{
    /**
     * Upload a file to public storage
     */
    public function upload(Request $request)
    {
        try {
            $request->validate([
                'file' => 'required|file|mimes:jpeg,png,jpg,gif,svg,webp|max:10240', // max 10MB
                'folder' => 'nullable|string'
            ]);

            if ($request->file('file')) {
                $folder = $request->input('folder', 'uploads');
                
                // Store file in storage/app/public/{folder}
                $path = $request->file('file')->store($folder, 'public');
                
                // Generate the public URL (force HTTPS)
                $url = str_replace('http://', 'https://', asset('storage/' . $path));

                return response()->json([
                    'success' => true,
                    'path' => $path,
                    'url' => $url
                ], 200);
            }

            return response()->json(['success' => false, 'error' => 'Arquivo não enviado'], 400);

        } catch (\Exception $e) {
            Log::error('Erro ao fazer upload do arquivo: ' . $e->getMessage());
            return response()->json(['success' => false, 'error' => $e->getMessage()], 500);
        }
    }

    /**
     * Delete a file from public storage using its URL
     */
    public function delete(Request $request)
    {
        try {
            $request->validate([
                'url' => 'required|string'
            ]);

            $url = $request->input('url');
            
            // Verifica se a URL pertence ao nosso servidor procurando por /storage/
            $storagePos = strpos($url, '/storage/');
            
            if ($storagePos !== false) {
                // Pega tudo que vem depois de '/storage/'
                $path = substr($url, $storagePos + 9); 
                
                if (Storage::disk('public')->exists($path)) {
                    Storage::disk('public')->delete($path);
                    return response()->json(['success' => true], 200);
                }
            } else {
                // É provavel que seja uma imagem antiga do Firebase.
                // Como não temos mais credenciais Firebase configuradas no Backend, 
                // simplesmente retornamos sucesso para não travar o Frontend.
                return response()->json(['success' => true, 'message' => 'Ignorado (Firebase URL)'], 200);
            }

            return response()->json(['success' => true, 'message' => 'Arquivo já deletado ou URL inválida (ignorado)'], 200);

        } catch (\Exception $e) {
            Log::error('Erro ao apagar o arquivo: ' . $e->getMessage());
            return response()->json(['success' => false, 'error' => $e->getMessage()], 500);
        }
    }
}
