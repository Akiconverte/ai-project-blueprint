<?php

namespace App\Http\Controllers;

use App\Dtos\ResponseErrorJsonDto;
use App\Helpers\AuthHelper;
use App\Models\PedidoLoja;
use App\Models\PedidoLojaProduto;
use App\Http\Controllers\MercadoPagoController;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PedidoLojaController extends Controller
{
    public function checkout(Request $request)
    {
        try {
            $idEmpresa = $request->input('id_empresa');
            $nomeCliente = $request->input('nome_cliente');
            $telefoneCliente = $request->input('telefone_cliente');
            $produtos = $request->input('produtos');
            $idCliente = $request->input('id_cliente') ?? null;
            $email = $request->input('email') ?? '';

            if (empty($produtos)) {
                return response()->json(['error' => 'Carrinho vazio'], 400);
            }

            // Resolve MercadoPagoController via Laravel Container to automatically inject dependencies
            $mpController = app(MercadoPagoController::class);

            $req = new Request();
            $req->merge([
                'idEmpresa' => $idEmpresa,
                'nome' => $nomeCliente,
                'telefone' => $telefoneCliente,
                'email' => $email,
                'id_cliente' => $idCliente,
                'produtos' => $produtos
            ]);

            $pixResponse = $mpController->gerarPixProduto($req);
            
            if ($pixResponse->getStatusCode() !== 200) {
                return $pixResponse;
            }

            $pixData = json_decode($pixResponse->getContent(), true);

            if (isset($pixData['status']) && $pixData['status'] === 'success') {
                return response()->json([
                    'success' => true,
                    'id_pedido' => $pixData['id_pedido'],
                    'qr_code' => $pixData['qr_code_url'], // Map qr_code_url to qr_code for the frontend
                    'qr_code_url' => $pixData['qr_code_url'],
                    'qr_code_base64' => $pixData['qr_code_base64']
                ]);
            } else {
                return response()->json(['error' => 'Erro ao gerar PIX: ' . json_encode($pixData)], 500);
            }
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }

    public function statusPagamento($id)
    {
        try {
            $pedido = PedidoLoja::find($id);
            if (!$pedido) {
                return response()->json(['error' => 'Pedido não encontrado'], 404);
            }

            return response()->json(['status_pagamento' => $pedido->status_pagamento]);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }

    public function getPedidosEmpresa(Request $request)
    {
        try {
            $idEmpresa = AuthHelper::getCompanyId();
            $pedidos = PedidoLoja::with('produtos.produto')
                ->where('id_empresa', $idEmpresa)
                ->orderBy('created_at', 'desc')
                ->get();
            
            return response()->json($pedidos, 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }

    public function updateStatusEntrega(Request $request, $id)
    {
        try {
            $idEmpresa = AuthHelper::getCompanyId();
            $pedido = PedidoLoja::where('id_empresa', $idEmpresa)
                ->where('id_pedido', $id)
                ->first();
            
            if (!$pedido) {
                return response()->json(['error' => 'Pedido não encontrado'], 404);
            }

            $pedido->status_entrega = $request->input('status_entrega');
            $pedido->save();

            return response()->json(['success' => true, 'pedido' => $pedido], 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }

    public function getPedidosCliente(Request $request)
    {
        try {
            $idEmpresa = $request->input('idEmpresa');
            $email = $request->input('email');
            $telefone = $request->input('telefone');
            $idCliente = $request->input('id_cliente');
            
            $query = PedidoLoja::with('produtos.produto')
                ->where('id_empresa', $idEmpresa);

            if ($idCliente) {
                $query->where('id_cliente', $idCliente);
            } elseif ($telefone) {
                $query->where('telefone_cliente', $telefone);
            } elseif ($email) {
                $query->where('email_cliente', $email);
            } else {
                return response()->json(['error' => 'Identificador do cliente é obrigatório.'], 400);
            }

            $pedidos = $query->orderBy('created_at', 'desc')->get();
            
            return response()->json($pedidos, 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }
}
