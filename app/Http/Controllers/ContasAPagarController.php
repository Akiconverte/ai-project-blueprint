<?php

namespace App\Http\Controllers;

use App\Dtos\ResponseErrorJsonDto;
use App\Dtos\ResponseJsonDto;
use App\Dtos\ResponseSuccessJsonDto;
use App\Helpers\AuthHelper;
use App\Helpers\Pagination;
use App\Http\Requests\StoreContasAPagarRequest;
use App\Http\Requests\UpdateContasAPagarRequest;
use App\Models\Agenda;
use App\Models\Compra;
use App\Models\ContasAPagar;
use App\Models\Notificacao;
use App\Models\NotificacaoUsuario;
use App\Models\Venda;
use App\Services\ContasAPagarService;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class ContasAPagarController extends Controller
{

    protected $contasAPagarService;

    /**
     * Construtor da classe
     *
     * @param ContasAPagarService $contasAPagarService
     */
    public function __construct(ContasAPagarService $contasAPagarService)
    {
        $this->contasAPagarService = $contasAPagarService;
    }

    /**
     * Display a listing of the resource.
     *
     * @return \Illuminate\Http\Response
     */
    public function index()
    {
        try {
            $response = $this->contasAPagarService->getAll();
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
                $this->contasAPagarService->search($request->query() ?? []),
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
            $response = $this->contasAPagarService->generateReport($request->query() ?? []);
            return response()->json($response, 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e->getMessage()), 500);
        }
    }

    /**
     * Display a listing of the resource.
     *
     * @return \Illuminate\Http\Response
     */
    public function getAllById()
    {
        try {
            $response = $this->contasAPagarService->getAllById();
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
    public function searchComissao(Request $request)
    {
        try {
            $response = Pagination::build(
                $this->contasAPagarService->searchComissao($request->query()),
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
    public function searchById(Request $request)
    {
        try {
            $response = Pagination::build(
                $this->contasAPagarService->searchById($request->query()),
                $request->all()
            );
            return response()->json($response, 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }

    /**
     * Store a newly created resource in storage.
     *
     * @param  \App\Http\Requests\StoreContasAPagarRequest  $request
     * @return \Illuminate\Http\Response
     */
    public function create(StoreContasAPagarRequest $request)
    {
        DB::beginTransaction();
        try {
            $dados = $request->all(['no_conta_a_pagar', 'id_compra', 'id_empresa', 'id_agenda', 'id_venda', 'vlr_total', 'dt_vencimento', 'dt_pagamento', 'dt_criacao', 'descricao', 'status_recorrencia_ativa', 'frequencia_recorrencia', 'dt_inicio_recorrencia', 'dt_termino_recorrencia', 'ultima_dt_pagamento', 'proxima_dt_vencimento', 'status_pagamento']);

            $dados['id_empresa'] = AuthHelper::getCompanyId();
            $dados['dt_criacao'] = now(); // Salva a data atual

            // Preenche a dt_inicio_recorrencia com base na frequencia_recorrencia
            if ($dados['status_recorrencia_ativa'] === true) {
                $hoje = now();
                switch ($dados['frequencia_recorrencia']) {
                    case 'mensal':
                        $dados['dt_inicio_recorrencia'] = $hoje->addMonth();
                        break;
                    case 'trimestral':
                        $dados['dt_inicio_recorrencia'] = $hoje->addMonths(3);
                        break;
                    case 'semestral':
                        $dados['dt_inicio_recorrencia'] = $hoje->addMonths(6);
                        break;
                    case 'anual':
                        $dados['dt_inicio_recorrencia'] = $hoje->addYear();
                        break;
                    default:
                        $dados['dt_inicio_recorrencia'] = $hoje; // Caso nenhuma frequência seja definida
                }
            }

            if ($dados['status_pagamento'] === 'Pago') {
                $dados['dt_pagamento'] = now();
            }

            if (!empty($dados['dt_pagamento']) && $dados['dt_pagamento'] < now() && $dados['status_pagamento'] != 'Pago' && $dados['status_pagamento'] != 'Cancelada') {
                $dados['status_pagamento'] = 'Pago';
            }

            $model = $this->contasAPagarService->create($dados);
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
     * @param  \App\Models\ContasAPagar  $contasAPagar
     * @return \Illuminate\Http\Response
     */
    public function getById($id)
    {
        try {
            $model = $this->contasAPagarService->getById($id);
            return response()->json($model, 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }

    /**
     * Update the specified resource in storage.
     *
     * @param  \App\Http\Requests\UpdateContasAPagarRequest  $request
     * @param  \App\Models\ContasAPagar  $contasAPagar
     * @return \Illuminate\Http\Response
     */
    public function update(UpdateContasAPagarRequest $request, ContasAPagar $contasAPagar)
    {
        DB::beginTransaction();
        try {
            $dados = $request->all();

            if ($contasAPagar->status_pagamento != $dados['status_pagamento'] && $request->input('status_pagamento') != 'Atrasada') {
                $this->atualizarStatusCompra($contasAPagar, $dados);
            }

            if ($dados['status_pagamento'] === 'Pago') {
                $dados['dt_pagamento'] = now();
            }

            if (!empty($dados['dt_pagamento']) && $dados['dt_pagamento'] < now() && $dados['status_pagamento'] != 'Pago' && $dados['status_pagamento'] != 'Cancelada') {
                $dados['status_pagamento'] = 'Pago';
            }

            if (
                $dados['status_pagamento'] === 'Pago' &&
                $contasAPagar->status_pagamento !== 'Pago'
                &&
                strpos($contasAPagar->no_conta_a_pagar, 'Comissão') === 0
            ) {
                $this->criarNotificacaoContaPaga($contasAPagar, $dados);
            }


            $model = $this->contasAPagarService->update($contasAPagar, $dados);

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
     * @param  \App\Models\ContasAPagar  $contasAPagar
     * @return \Illuminate\Http\Response
     */
    public function destroy(ContasAPagar $contasAPagar)
    {
        DB::beginTransaction();

        try {
            // Deleta a entrada em Contas a Pagar
            $this->contasAPagarService->delete($contasAPagar);

            // Verifica se há um ID de compra associado
            if ($contasAPagar->id_compra) {
                // Deleta a compra associada
                Compra::where('id_compra', $contasAPagar->id_compra)->delete();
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
     * Atualiza o status_pagamento da compra relacionado à conta.
     *
     * @param  \App\Models\ContasAPagar  $contasAPagar
     * @param  array  $dados
     * @return void
     */
    private function atualizarStatusCompra(ContasAPagar $contasAPagar, array $dados)
    {
        // Encontrar a compra relacionada a esta conta
        $compra = Compra::where('id_compra', $contasAPagar->id_compra)->first();

        if ($compra) {

            $compra->status_pagamento = $dados['status_pagamento'];
            $compra->save();
        }
    }

    /**
     * Cria notificação da comissão quando ela e atualizada para paga.
     *
     * @param  \App\Models\ContasAPagar  $contasAPagar
     * @param  array  $dados
     * @return void
     */
    private function criarNotificacaoContaPaga(ContasAPagar $contasAPagar, array $dados)
    {
        // Determina de onde extrair o ID do usuário e da transação
        $id_usuario = null;
        $id_transacao = null;
        $tipo_transacao = null;
        $nome_conta = $contasAPagar->no_conta_a_pagar;

        if (!empty($contasAPagar->id_agenda)) {
            // Se a conta está vinculada a uma agenda
            $agenda = Agenda::find($contasAPagar->id_agenda);
            $id_usuario = $agenda->id_usuario;
            $id_transacao = $agenda->id_agenda;
            $tipo_transacao = 'Agenda';
        } elseif (!empty($contasAPagar->id_venda)) {
            // Se a conta está vinculada a uma venda
            $venda = Venda::find($contasAPagar->id_venda);
            $id_usuario = $venda->id_usuario;
            $id_transacao = $venda->id_venda;
            $tipo_transacao = 'Venda';
        }

        // Se encontrarmos o ID do usuário, criamos a notificação
        if ($id_usuario) {
            $mensagem = sprintf(
                'A comissão referente à %s #%d - %s foi marcada como paga.',
                $tipo_transacao,
                $id_transacao,
                $nome_conta
            );

            $notificacao = Notificacao::create([
                'id_empresa' => AuthHelper::getCompanyId(),
                'ds_tipo_evento' => 'Comissão Paga',
                'ds_mensagem' => $mensagem,
                'dt_criacao' => now()
            ]);

            NotificacaoUsuario::create([
                'id_notificacao' => $notificacao->id_notificacao,
                'id_empresa' => AuthHelper::getCompanyId(),
                'id_usuario' => $id_usuario,
                'in_visualizado' => false,
                'dt_criacao' => now()
            ]);
        }
    }
}
