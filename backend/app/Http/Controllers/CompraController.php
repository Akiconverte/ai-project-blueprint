<?php

namespace App\Http\Controllers;

use App\Dtos\ResponseErrorJsonDto;
use App\Dtos\ResponseJsonDto;
use App\Dtos\ResponseSuccessJsonDto;
use App\Helpers\AuthHelper;
use App\Helpers\Pagination;
use App\Http\Requests\StoreCompraRequest;
use App\Http\Requests\UpdateCompraRequest;
use App\Models\Compra;
use App\Models\ContasAPagar;
use App\Models\Produto;
use App\Services\CompraService;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use PhpParser\Node\Stmt\TryCatch;

class CompraController extends Controller
{

    protected $compraService;

    /**
     * Construtor da classe
     *
     * @param CompraService $compraService
     */
    public function __construct(CompraService $compraService)
    {
        $this->compraService = $compraService;
    }

    /**
     * Display a listing of the resource.
     *
     * @return \Illuminate\Http\Response
     */
    public function index()
    {
        try {
            $response = $this->compraService->getAll();
            return response()->json(new ResponseJsonDto($response), 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }

    /**
     * Display a listing of the resource.
     *
     * @return \Illuminate\Http\Response
     */
    public function search(Request $request)
    {
        try {
            $response = Pagination::build(
                $this->compraService->search($request->query()),
                $request->all()
            );
            return response()->json($response, 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }

    /**
     * Generate a report from paginated results.
     *
     * @return \Illuminate\Http\Response
     */
    public function generateReport(Request $request)
    {
        try {
            $response = $this->compraService->generateReport($request->query());
            return response()->json($response, 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }

    /**
     * Store a newly created resource in storage.
     *
     * @param  \App\Http\Requests\StoreCompraRequest  $request
     * @return \Illuminate\Http\Response
     */
    public function create(StoreCompraRequest $request)
    {
        try {
            DB::beginTransaction();

            $dados = $request->all(['id_pro', 'id_empresa', 'qt_compra', 'dt_compra', 'dt_criacao', 'vlr_total_compra', 'status_pagamento', 'id_fornecedor']);

            $dados['dt_criacao'] = now(); // Salva a data atual

            $dados['id_empresa'] = AuthHelper::getCompanyId();

            if ($dados['status_pagamento'] === 'Pago') {
                $dados['dt_compra'] = now();
            }

            if (!empty($dados['dt_compra']) && $dados['dt_compra'] < now() && $dados['status_pagamento'] != 'Pago' && $dados['status_pagamento'] != 'Cancelada') {
                $dados['status_pagamento'] = 'Pago';
            }

            $model = $this->compraService->create($dados);

            // Atualizar estoque do produto comprado
            $produto = Produto::findOrFail($dados['id_pro']);
            $produto->estoque += $dados['qt_compra'];
            $produto->save();

            $this->criarContaAPagar($model, $dados);

            DB::commit();
            return response()->json(new ResponseSuccessJsonDto(
                'Item criado com sucesso!',
                $model
            ), 201);
        } catch (Exception $e) {
            DB::rollback();
            return response()->json(new ResponseErrorJsonDto($e->getMessage()), 500);
        }
    }

    /**
     * Display the specified resource.
     *
     * @param  \App\Models\Compra  $compra
     * @return \Illuminate\Http\Response
     */
    public function getById($id)
    {
        try {
            $model = $this->compraService->getById($id);
            return response()->json($model, 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }

    /**
     * Update the specified resource in storage.
     *
     * @param  \App\Http\Requests\UpdateCompraRequest  $request
     * @param  \App\Models\compra  $compra
     * @return \Illuminate\Http\Response
     */
    public function update(UpdateCompraRequest $request, Compra $compra)
    {
        try {
            DB::beginTransaction();

            $dados = $request->all();

            $this->atualizarEstoqueAposCompra($compra, $dados);

            $this->atualizarValorContaAPagar($compra, $dados);

            if ($compra->status_pagamento != $dados['status_pagamento']) {
                $this->atualizarStatusContaAPagar($compra, $dados);
            }

            if ($dados['status_pagamento'] === 'Pago') {
                $dados['dt_compra'] = now();
            }

            if (!empty($dados['dt_compra']) && $dados['dt_compra'] < now() && $dados['status_pagamento'] != 'Pago' && $dados['status_pagamento'] != 'Cancelada') {
                $dados['status_pagamento'] = 'Pago';
            }

            $model = $this->compraService->update($compra, $dados);

            DB::commit();
            return response()->json(new ResponseSuccessJsonDto(
                'Item alterado com sucesso!',
                $model
            ), 201);
        } catch (Exception $e) {
            DB::rollBack();
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }

    /**
     * Remove the specified resource from storage.
     *
     * @param  \App\Models\Compra  $compra
     * @return \Illuminate\Http\Response
     */
    public function destroy(Compra $compra)
    {
        DB::beginTransaction();

        try {
            // Deleta a compra
            $this->compraService->delete($compra);

            // Deleta as entradas em Contas a Pagar com o mesmo ID da compra
            ContasAPagar::where('id_compra', $compra->id)->delete();

            DB::commit();

            return response()->json(new ResponseSuccessJsonDto(
                'Item excluído com sucesso!'
            ), 201);
        } catch (Exception $e) {
            DB::rollBack();
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }


    /**
     * AAtualiza o estoque do produto após uma compra.
     *
     * @param  \App\Models\Compra  $compra
     * @param  array  $dados
     * @return void
     */
    private function atualizarEstoqueAposCompra(Compra $compra, array $dados)
    {

        $novaQuantidade = $dados['qt_compra'] ?? $compra->qt_compra;
        $diferencaQuantidade = $novaQuantidade - $compra->qt_compra;

        if ($diferencaQuantidade != 0) {
            $produto = Produto::findOrFail($compra->id_pro);

            $produto->estoque += $diferencaQuantidade;
            $produto->save();
        }
    }

    /**
     * Cria uma conta a pagar da compra.
     *
     * @param  \App\Models\Compra  $compra
     * @param  array  $dados
     * @return void
     */
    private function criarContaAPagar(Compra $compra, array $dados)
    {
        $produto = Produto::findOrFail($dados['id_pro']);
        $nomeProduto = $produto->no_pro;

        ContasAPagar::create([
            'no_conta_a_pagar' => 'Compra - ' . $nomeProduto,
            'id_empresa' => $dados['id_empresa'],
            'status_pagamento' => $dados['status_pagamento'],
            'id_compra' => $compra->id_compra,
            'vlr_total' => $dados['vlr_total_compra'],
            'dt_pagamento' => $dados['dt_compra'],
            'dt_criacao' => $dados['dt_criacao'],
        ]);
    }

    /**
     * Atualiza o valor da conta relacionado à compra.
     *
     * @param  \App\Models\Compra  $compra
     * @param  array  $dados
     * @return void
     */
    private function atualizarValorContaAPagar(Compra $compra, array $dados)
    {
        $novoValorTotal = $dados['vlr_total_compra'] ?? $compra->vlr_total_compra;

        $diferencaValorTotal = $novoValorTotal - $compra->vlr_total_compra;

        if ($diferencaValorTotal != 0) {
            // Encontrar a conta a pagar relacionada a esta compra
            $contaAPagar = ContasAPagar::where('id_compra', $compra->id_compra)->first();

            if ($contaAPagar) {

                $contaAPagar->vlr_total = $diferencaValorTotal;
                $contaAPagar->save();
            }
        }
    }


    /**
     * Atualiza o status_pagamento da conta relacionado à compra.
     *
     * @param  \App\Models\Compra  $compra
     * @param  array  $dados
     * @return void
     */
    private function atualizarStatusContaAPagar(Compra $compra, array $dados)
    {
        // Encontrar a conta a pagar relacionada a esta compra
        $contaAPagar = ContasAPagar::where('id_compra', $compra->id_compra)->first();

        if ($contaAPagar) {

            $contaAPagar->status_pagamento = $dados['status_pagamento'];
            $contaAPagar->save();
        }
    }
}
