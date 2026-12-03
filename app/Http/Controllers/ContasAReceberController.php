<?php

namespace App\Http\Controllers;

use App\Dtos\ResponseErrorJsonDto;
use App\Dtos\ResponseJsonDto;
use App\Dtos\ResponseSuccessJsonDto;
use App\Helpers\AuthHelper;
use App\Helpers\Pagination;
use App\Http\Requests\StoreContasAReceberRequest;
use App\Http\Requests\UpdateContasAReceberRequest;
use App\Models\Agenda;
use App\Models\Compra;
use App\Models\ContasAPagar;
use App\Models\ContasAReceber;
use App\Models\Venda;
use App\Services\ContasAReceberService;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ContasAReceberController extends Controller
{

    protected $contasAReceberService;

    /**
     * Construtor da classe
     *
     * @param ContasAReceberService $contasAReceberService
     */
    public function __construct(ContasAReceberService $contasAReceberService)
    {
        $this->contasAReceberService = $contasAReceberService;
    }

    /**
     * Display a listing of the resource.
     *
     * @return \Illuminate\Http\Response
     */
    public function index()
    {
        try {
            $response = $this->contasAReceberService->getAll();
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
                $this->contasAReceberService->search($request->query()),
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
            $response = $this->contasAReceberService->generateReport($request->query() ?? []);
            return response()->json($response, 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e->getMessage()), 500);
        }
    }


    /**
     * Store a newly created resource in storage.
     *
     * @param  \App\Http\Requests\StoreContasAReceberRequest  $request
     * @return \Illuminate\Http\Response
     */
    public function create(StoreContasAReceberRequest $request)
    {
        DB::beginTransaction();
        try {
            $dados = $request->all(['no_conta_a_receber', 'id_empresa', 'id_agenda', 'id_venda', 'vlr_total', 'dt_vencimento', 'dt_pagamento', 'dt_criacao', 'descricao', 'status_recorrencia_ativa', 'frequencia_recorrencia', 'dt_geracao_recorrencia', 'dt_termino_recorrencia', 'ultima_dt_pagamento', 'proxima_dt_vencimento', 'status_pagamento']);

            $dados['id_empresa'] = AuthHelper::getCompanyId();
            $dados['dt_criacao'] = now(); // Salva a data atual

            // Preenche a dt_geracao_recorrencia com base na frequencia_recorrencia
            if ($dados['status_recorrencia_ativa'] === true) {
                $hoje = now();
                switch ($dados['frequencia_recorrencia']) {
                    case 'mensal':
                        $dados['dt_geracao_recorrencia'] = $hoje->addMonth();
                        break;
                    case 'trimestral':
                        $dados['dt_geracao_recorrencia'] = $hoje->addMonths(3);
                        break;
                    case 'semestral':
                        $dados['dt_geracao_recorrencia'] = $hoje->addMonths(6);
                        break;
                    case 'anual':
                        $dados['dt_geracao_recorrencia'] = $hoje->addYear();
                        break;
                    default:
                        $dados['dt_geracao_recorrencia'] = $hoje; // Caso nenhuma frequência seja definida
                }
            }

            if ($dados['status_pagamento'] === 'Pago') {
                $dados['dt_pagamento'] = now();
            }

            if (!empty($dados['dt_pagamento']) && $dados['dt_pagamento'] < now() && $dados['status_pagamento'] != 'Pago' && $dados['status_pagamento'] != 'Cancelada') {
                $dados['status_pagamento'] = 'Pago';
            }

            $model = $this->contasAReceberService->create($dados);

            DB::commit();
            return response()->json(new ResponseSuccessJsonDto(
                'Item criado com sucesso!',
                $model
            ), 201);
        } catch (Exception $e) {
            DB::rollBack();
            return response()->json(new ResponseErrorJsonDto($e->getMessage()), 500);
        }
    }

    /**
     * Display the specified resource.
     *
     * @param  \App\Models\ContasAReceber  $contasAReceber
     * @return \Illuminate\Http\Response
     */
    public function getById($id)
    {
        try {
            $model = $this->contasAReceberService->getById($id);
            return response()->json($model, 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }

    /**
     * Update the specified resource in storage.
     *
     * @param  \App\Http\Requests\UpdateContasAReceberRequest  $request
     * @param  \App\Models\ContasAReceber  $contasAReceber
     * @return \Illuminate\Http\Response
     */
    public function update(UpdateContasAReceberRequest $request, ContasAReceber $contasAReceber)
    {
        DB::beginTransaction();
        try {
            $dados = $request->all();

            if ($contasAReceber->status_pagamento != $dados['status_pagamento'] && $request->input('status_pagamento') != 'Atrasada') {
                $this->atualizarStatusVendaEAgenda($contasAReceber, $dados);
            }

            if ($contasAReceber->status_pagamento != $dados['status_pagamento'] && $request->input('status_pagamento') === 'Cancelada') {
                $this->atualizarStatusComissaoVendaEAgenda($contasAReceber, $dados);
            }

            if ($dados['status_pagamento'] === 'Pago') {
                $dados['dt_pagamento'] = now();
            }

            if (!empty($dados['dt_pagamento']) && $dados['dt_pagamento'] < now() && $dados['status_pagamento'] != 'Pago' && $dados['status_pagamento'] != 'Cancelada') {
                $dados['status_pagamento'] = 'Pago';
            }

            $model = $this->contasAReceberService->update($contasAReceber, $dados);

            DB::commit();
            return response()->json(new ResponseSuccessJsonDto(
                'Item alterado com sucesso!',
                $model
            ), 201);
        } catch (Exception $e) {
            DB::rollBack();
            return response()->json(new ResponseErrorJsonDto($e->getMessage()), 500);
        }
    }

    /**
     * Remove the specified resource from storage.
     *
     * @param  \App\Models\ContasAReceber  $contasAReceber
     * @return \Illuminate\Http\Response
     */
    public function destroy(ContasAReceber $contasAReceber)
    {
        DB::beginTransaction();

        try {
            // Obtém o ID da venda associada à entrada em Contas a Receber
            $idVenda = $contasAReceber->id_venda;
            $idAgenda = $contasAReceber->id_agenda;

            // Deleta a entrada em Contas a Receber
            $this->contasAReceberService->delete($contasAReceber);

            if ($idVenda) {
                // Deleta a entrada correspondente em Contas a Pagar
                ContasAPagar::where('id_venda', $idVenda)->delete();

                // Deleta a venda associada
                Venda::where('id_venda', $idVenda)->delete();
            }

            if ($idAgenda) {
                // Deleta a entrada correspondente em Contas a Pagar
                ContasAPagar::where('id_agenda', $idAgenda)->delete();

                // Deleta a agenda associada
                Agenda::where('id_agenda', $idAgenda)->delete();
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
     * Atualiza o status_pagamento da Venda relacionado à conta.
     *
     * @param  \App\Models\ContasAReceber  $contasAReceber
     * @param  array  $dados
     * @return void
     */
    private function atualizarStatusVendaEAgenda(ContasAReceber $contasAReceber, array $dados)
    {
        // Encontrar a venda relacionada a esta conta
        $venda = Venda::where('id_venda', $contasAReceber->id_venda)->first();

        if ($venda) {

            $venda->status = $dados['status_pagamento'];
            $venda->dt_pagamento = $contasAReceber->dt_pagamento;
            $venda->save();
        }

        // Encontrar a agenda relacionada a esta conta
        $agenda = Agenda::where('id_agenda', $contasAReceber->id_agenda)->first();

        if ($agenda) {

            $agenda->status_servico = $dados['status_pagamento'];
            $agenda->dt_pagamento = $contasAReceber->dt_pagamento;
            $agenda->save();
        }
    }


    /**
     * Atualiza o status da conta p relacionado à conta r.
     *
     * @param  \App\Models\ContasAReceber  $contasAReceber
     * @param  array  $dados
     * @return void
     */
    private function atualizarStatusComissaoVendaEAgenda(ContasAReceber $contasAReceber, array $dados)
    {
        // Encontrar a conta p relacionada a esta conta r
        $ContasAPagar = ContasAPagar::where('id_venda', $contasAReceber->id_venda)->first();

        if ($ContasAPagar) {

            $ContasAPagar->status_pagamento = $dados['status_pagamento'];
            $ContasAPagar->save();
        }

        // Encontrar a conta p relacionada a esta conta r
        $ContasAPagar = ContasAPagar::where('id_agenda', $contasAReceber->id_agenda)->first();

        if ($ContasAPagar) {

            $ContasAPagar->status_pagamento = $dados['status_pagamento'];
            $ContasAPagar->save();
        }
    }
}
