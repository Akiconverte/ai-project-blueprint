<?php

namespace App\Http\Controllers;

use App\Dtos\ResponseErrorJsonDto;
use App\Dtos\ResponseJsonDto;
use App\Dtos\ResponseSuccessJsonDto;
use App\Helpers\AuthHelper;
use App\Helpers\Pagination;
use App\Http\Requests\StoreVenda2Request;
use App\Http\Requests\StoreVendaRequest;
use App\Http\Requests\UpdateVendaRequest;
use App\Models\Cliente;
use App\Models\ContasAPagar;
use App\Models\ContasAReceber;
use App\Models\Produto;
use App\Models\User;
use App\Models\Venda;
use App\Services\VendaService;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class VendaController extends Controller
{

    protected $vendaService;

    /**
     * Construtor da classe
     *
     * @param VendaService $vendaService
     */
    public function __construct(VendaService $vendaService)
    {
        $this->vendaService = $vendaService;
    }

    /**
     * Display a listing of the resource.
     *
     * @return \Illuminate\Http\Response
     */
    public function index()
    {
        try {
            $response = $this->vendaService->getAll();
            return response()->json($response, 200);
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
                $this->vendaService->search($request->query()),
                $request->all()
            );
            return response()->json($response, 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }

    /**
     * Display a listing of the resource.
     *
     * @return \Illuminate\Http\Response
     */
    public function searchVendaComanda(Request $request)
    {
        try {
            $response = Pagination::build(
                $this->vendaService->searchVendaComanda($request->query()),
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
            $response = $this->vendaService->generateReport($request->query());
            return response()->json($response, 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }

    /**
     * Store a newly created resource in storage.
     *
     * @param  \App\Http\Requests\StoreVendaRequest  $request
     * @return \Illuminate\Http\Response
     */
    public function create(StoreVendaRequest $request)
    {
        DB::beginTransaction();

        try {
            $dados = $request->all(['id_usuario', 'id_empresa', 'id_pro', 'id_cliente', 'id_comanda', 'valor_total_venda', 'quantidade', 'dt_criacao', 'dt_pagamento', 'id_forma_pagamento', 'status']);

            $dados['dt_criacao'] = now(); // Salva a data atual

            $dados['id_empresa'] = AuthHelper::getCompanyId();


            if ($dados['status'] === 'Pago') {
                $dados['dt_pagamento'] = now();
            }

            if (!empty($dados['dt_pagamento']) && $dados['dt_pagamento'] < now() && $dados['status'] != 'Pago' && $dados['status'] != 'Cancelada') {
                $dados['status'] = 'Pago';
            }


            $model = $this->vendaService->create($dados);

            // Optimization: fetch product once
            $produto = Produto::findOrFail($dados['id_pro']);
            $dados['_produto_obj'] = $produto;

            // Atualizar estoque do produto vendido
            $produto->estoque -= $dados['quantidade'];
            $produto->save();

            $this->criarContaAPagarDaComissao($model, $dados);

            $this->criarContaAReceber($model, $dados);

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


    public function create2(StoreVenda2Request $request)
    {
        DB::beginTransaction();

        try {
            $dadosVenda = $request->only(['id_usuario', 'id_empresa', 'id_pro', 'id_cliente', 'id_comanda', 'valor_total_venda', 'quantidade', 'dt_criacao', 'dt_pagamento', 'id_forma_pagamento', 'status']);
            $dadosVenda['dt_criacao'] = now(); // Salva a data atual


            $cliente = null;
            $telefone = $request->input('tel_cliente');

            // Verificar se o cliente já existe com base no número de telefone
            if (!empty($telefone)) {
                $cliente = Cliente::where('tel_cliente', $telefone)->first();
            }

            // Se o cliente não existir, crie um novo
            if (!$cliente) {
                $dadosCliente = $request->only(['no_cliente', 'tel_cliente', 'id_empresa']);
                $dadosCliente['dt_criacao'] = now(); // Salva a data atual
                $cliente = Cliente::create($dadosCliente);
            }

            // Obtém o produto para calcular o valor total da venda
            $produto = Produto::findOrFail($dadosVenda['id_pro']);
            $dadosVenda['_produto_obj'] = $produto;
            $valorTotalVenda = $produto->preco_venda * $dadosVenda['quantidade'];
            $dadosVenda['valor_total_venda'] = $valorTotalVenda;

            // Agora que temos o cliente, podemos usá-lo para criar a venda
            $dadosVenda['id_cliente'] = $cliente->id_cliente;
            $model = $this->vendaService->create($dadosVenda);

            // Atualizar estoque do produto vendido
            $produto->estoque -= $dadosVenda['quantidade'];
            $produto->save();

            $this->criarContaAReceber($model, $dadosVenda);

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
     * @param  \App\Models\Venda  $venda
     * @return \Illuminate\Http\Response
     */
    public function getById($id)
    {
        try {
            $model = $this->vendaService->getById($id);
            return response()->json($model, 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }

    /**
     * Update the specified resource in storage.
     *
     * @param  \App\Http\Requests\UpdateVendaRequest  $request
     * @param  \App\Models\Venda  $venda
     * @return \Illuminate\Http\Response
     */
    public function update(UpdateVendaRequest $request, Venda $venda)
    {
        DB::beginTransaction();

        try {

            $dados = $request->all();

            $this->atualizarEstoqueAposVenda($venda, $dados);

            $this->atualizarValorComissaoDeContasAPagar($venda, $dados);

            $this->atualizarValorDeContasAReceber($venda, $dados);

            if ($venda->status != $dados['status'] && $request->input('status') === 'Cancelada') {
                $this->atualizarStatusComissaoVenda($venda, $dados);
            }

            if ($venda->status != $dados['status']) {
                $this->atualizarStatusContaAReceber($venda, $dados);
            }

            if ($dados['status'] === 'Pago') {
                $dados['dt_pagamento'] = now();
            }

            if (!empty($dados['dt_pagamento']) && $dados['dt_pagamento'] < now() && $dados['status'] != 'Pago' && $dados['status'] != 'Cancelada') {
                $dados['status'] = 'Pago';
            }

            $model = $this->vendaService->update($venda, $dados);


            DB::commit();
            return response()->json(new ResponseSuccessJsonDto(
                'Item alterado com sucesso!',
                $model
            ), 201);
        } catch (Exception $e) {
            DB::rollback();
            return response()->json(new ResponseErrorJsonDto($e->getMessage()), 500);
        }
    }

    /**
     * Remove the specified resource from storage.
     *
     * @param  \App\Models\Venda  $venda
     * @return \Illuminate\Http\Response
     */
    public function destroy(Venda $venda)
    {
        DB::beginTransaction();

        try {
            // Deleta a venda
            $this->vendaService->delete($venda);

            if ($venda->id_venda) {
                // Deleta as entradas em Contas a Pagar e Contas a Receber com o mesmo ID de venda
                ContasAPagar::where('id_venda', $venda->id)->delete();

                ContasAReceber::where('id_venda', $venda->id)->delete();
            }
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
     * Atualiza o estoque do produto após uma venda.
     *
     * @param  \App\Models\Venda  $venda
     * @param  array  $dados
     * @return void
     */
    private function atualizarEstoqueAposVenda(Venda $venda, array $dados)
    {

        $novaQuantidade = $dados['quantidade'] ?? $venda->quantidade;
        $diferencaQuantidade = $novaQuantidade - $venda->quantidade;

        // Atualizar estoque do produto se a quantidade vendida foi alterada
        if ($diferencaQuantidade != 0) {
            $produto = Produto::findOrFail($venda->id_pro);
            $produto->estoque -= $diferencaQuantidade;
            $produto->save();
        }
    }


    /**
     * Cria uma conta a pagar da comissão da venda.
     *
     * @param  \App\Models\Venda  $venda
     * @param  array  $dados
     * @return void
     */
    public function criarContaAPagarDaComissao(Venda $venda, array $dados)
    {
        if (isset($dados['id_usuario'])) {
            $produto = isset($dados['_produto_obj']) ? $dados['_produto_obj'] : Produto::findOrFail($dados['id_pro']);

            $nomeProduto = $produto->no_pro;
            $comissao = $dados['valor_total_venda'] * ($produto->ds_comissao / 100);

            if ($comissao > 0) {
                ContasAPagar::create([
                    'no_conta_a_pagar' => 'Comissão - Venda - ' . $nomeProduto,
                    'id_empresa' => $dados['id_empresa'],
                    'status_pagamento' => "Pendente",
                    'id_venda' => $venda->id_venda,
                    'vlr_total' => $comissao,
                    'dt_criacao' => $dados['dt_criacao'],
                ]);
            }
        }
    }


    /**
     * Atualiza o valor da comissão dentro das contas a pagar relacionadas à venda.
     *
     * @param  \App\Models\Venda  $venda
     * @param  array  $dados
     * @return void
     */
    private function atualizarValorComissaoDeContasAPagar(Venda $venda, array $dados)
    {
        $novoValorTotal = $dados['valor_total_venda'] ?? $venda->valor_total_venda;

        $diferencaValorTotal = $novoValorTotal - $venda->valor_total_venda;

        if (isset($dados['id_usuario'])) {
            if ($diferencaValorTotal != 0) {
                // Encontrar a conta a pagar relacionada a esta venda
                $contaAPagar = ContasAPagar::where('id_venda', $venda->id_venda)->first();

                if ($contaAPagar) {
                    $produto = Produto::findOrFail($venda->id_pro);

                    $comissao = $novoValorTotal * ($produto->ds_comissao / 100);

                    $contaAPagar->vlr_total = $comissao;
                    $contaAPagar->save();
                }
            }
        }
    }

    /**
     * Atualiza o status da conta relacionado à venda.
     *
     * @param  \App\Models\Venda  $venda
     * @param  array  $dados
     * @return void
     */
    private function atualizarStatusComissaoVenda(Venda $venda, array $dados)
    {
        // Encontrar a venda relacionada a esta conta
        $ContasAPagar = ContasAPagar::where('id_venda', $venda->id_venda)->first();

        if ($ContasAPagar) {

            $ContasAPagar->status_pagamento = $dados['status'];
            $ContasAPagar->save();
        }
    }


    /**
     * Atualiza o valor da conta a Receber relacionadas à venda.
     *
     * @param  \App\Models\Venda  $venda
     * @param  array  $dados
     * @return void
     */
    private function atualizarValorDeContasAReceber(Venda $venda, array $dados)
    {
        $novoValorTotal = $dados['valor_total_venda'] ?? $venda->valor_total_venda;

        $diferencaValorTotal = $novoValorTotal - $venda->valor_total_venda;

        if (isset($dados['id_usuario'])) {
            if ($diferencaValorTotal != 0) {
                // Encontrar a conta a Receber relacionada a esta venda
                $contaAReceber = ContasAReceber::where('id_venda', $venda->id_venda)->first();

                if ($contaAReceber) {
                    $contaAReceber->vlr_total = $diferencaValorTotal;
                    $contaAReceber->save();
                }
            }
        }
    }

    /**
     * Atualiza o status_pagamento da conta relacionado à venda.
     *
     * @param  \App\Models\Venda  $venda
     * @param  array  $dados
     * @return void
     */
    private function atualizarStatusContaAReceber(Venda $venda, array $dados)
    {
        // Encontrar a conta a Receber relacionada a esta venda
        $contaAReceber = ContasAReceber::where('id_venda', $venda->id_venda)->first();

        if ($contaAReceber) {

            $contaAReceber->status_pagamento = $dados['status'];
            $contaAReceber->dt_pagamento = $venda->dt_pagamento;
            $contaAReceber->save();
        }
    }


    /**
     * Cria uma conta a receber da venda.
     *
     * @param  \App\Models\Venda  $venda
     * @param  array  $dados
     * @return void
     */
    public function criarContaAReceber(Venda $venda, array $dados)
    {
        $produto = isset($dados['_produto_obj']) ? $dados['_produto_obj'] : Produto::findOrFail($dados['id_pro']);

        $nomeProduto = $produto->no_pro;

        $valorTotalVenda = $dados['valor_total_venda'];

        ContasAReceber::create([
            'no_conta_a_receber' => 'Venda - ' . $nomeProduto,
            'id_empresa' => $dados['id_empresa'],
            'status_pagamento' => $dados['status'],
            'id_venda' => $venda->id_venda,
            'vlr_total' => $valorTotalVenda,
            'dt_pagamento' => $dados['dt_pagamento'],
            'dt_criacao' => $dados['dt_criacao'],
        ]);
    }
}
