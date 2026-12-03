<?php

namespace App\Http\Controllers;

use App\Models\Empresa;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class AdminEmpresaController extends Controller
{
    /**
     * List all companies with filters and pagination
     */
    public function index(Request $request)
    {
        try {
            $query = Empresa::query();

            if ($request->has('search')) {
                $search = $request->input('search');
                $query->where(function($q) use ($search) {
                    $q->where('no_empresa', 'like', '%' . $search . '%')
                      ->orWhere('nu_cnpj_cpf', 'like', '%' . $search . '%')
                      ->orWhere('tel_empresa', 'like', '%' . $search . '%')
                      ->orWhere('id_empresa', 'like', '%' . $search . '%');
                });
            }

            if ($request->has('plano')) {
                $query->where('plano', $request->input('plano'));
            }

            $empresas = $query->orderBy('id_empresa', 'desc')->paginate($request->input('per_page', 10));

            return response()->json($empresas, 200);

        } catch (\Exception $e) {
            Log::error('Erro ao listar empresas no Admin: ' . $e->getMessage());
            return response()->json(['error' => 'Erro interno ao listar empresas.'], 500);
        }
    }

    /**
     * Update company plan details
     */
    public function updatePlan(Request $request, $id)
    {
        try {
            $request->validate([
                'plano' => 'required|string',
                'dt_expiracao' => 'required|date',
                'dt_pagamento' => 'nullable|date',
                'no_empresa' => 'nullable|string',
                'nu_cnpj_cpf' => 'nullable|string',
                'tel_empresa' => 'nullable|string'
            ]);

            $empresa = Empresa::find($id);
            if (!$empresa) {
                return response()->json(['error' => 'Empresa não encontrada.'], 404);
            }

            $empresa->plano = $request->input('plano');
            $empresa->dt_expiracao = $request->input('dt_expiracao');
            
            if ($request->has('dt_pagamento')) {
                $empresa->dt_pagamento = $request->input('dt_pagamento');
            }
            if ($request->has('no_empresa')) {
                $empresa->no_empresa = $request->input('no_empresa');
            }
            if ($request->has('nu_cnpj_cpf')) {
                $empresa->nu_cnpj_cpf = $request->input('nu_cnpj_cpf');
            }
            if ($request->has('tel_empresa')) {
                $empresa->tel_empresa = $request->input('tel_empresa');
            }

            $empresa->save();

            Log::info("Plano da empresa {$empresa->no_empresa} atualizado por admin.");

            return response()->json([
                'success' => true,
                'message' => 'Plano e informações da empresa atualizados com sucesso.',
                'data' => $empresa
            ], 200);

        } catch (\Exception $e) {
            Log::error('Erro ao atualizar plano de empresa no Admin: ' . $e->getMessage());
            return response()->json(['error' => 'Erro ao atualizar plano: ' . $e->getMessage()], 500);
        }
    }
}
