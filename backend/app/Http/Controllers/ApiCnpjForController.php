<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

class ApiCnpjForController extends Controller
{
    public function fetchFornecedorData($cnpj)
    {
        // URL da API que você está usando
        $apiUrl = 'https://brasilapi.com.br/api/cnpj/v1/';

        try {
            // Consulta a API externa
            $response = Http::get($apiUrl . $cnpj);

            // Verifica se a resposta é bem-sucedida
            if ($response->successful()) {
                return response()->json($response->json());
            } else {
                return response()->json(['message' => 'Erro ao buscar dados'], 500);
            }
        } catch (\Exception $e) {
            // Em caso de erro, retorna uma mensagem de erro
            return response()->json(['message' => 'Erro ao buscar dados'], 500);
        }
    }
}
