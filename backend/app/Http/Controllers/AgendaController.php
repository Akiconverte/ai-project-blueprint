<?php

namespace App\Http\Controllers;

use App\Dtos\ResponseErrorJsonDto;
use App\Dtos\ResponseJsonDto;
use App\Dtos\ResponseSuccessJsonDto;
use App\Helpers\AuthHelper;
use App\Helpers\Pagination;
use App\Http\Requests\StoreAgendaRequest;
use App\Http\Requests\UpdateAgendaRequest;
use App\Models\Agenda;
use App\Models\Cliente;
use App\Models\Comandas;
use App\Models\ContasAPagar;
use App\Models\ContasAReceber;
use App\Models\Servico;
use App\Models\Usuario;
use App\Services\AgendaService;
use App\Services\ScheduledMessageService;
use Exception;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class AgendaController extends Controller
{

    protected $agendaService;
    protected $scheduledMessageService;

    /**
     * Construtor da classe
     *
     * @param AgendaService $agendaService
     */
    public function __construct(AgendaService $agendaService, ScheduledMessageService $scheduledMessageService)
    {
        $this->agendaService = $agendaService;
        $this->scheduledMessageService = $scheduledMessageService;
    }

    /**
     * Display a listing of the resource.
     *
     * @return \Illuminate\Http\Response
     */
    public function index()
    {
        try {
            $response = $this->agendaService->getAll();
            return response()->json(new ResponseJsonDto($response), 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }

    public function getData(Request $request)
    {
        try {
            $response = $this->agendaService->getData($request->query());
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
    public function search(Request $request)
    {
        try {
            $response = Pagination::build(
                $this->agendaService->search($request->query()),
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
    public function searchEmp(Request $request)
    {
        try {
            $response = $this->agendaService->searchEmp($request->query());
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
    public function getStatusPagamento(Request $request)
    {
        try {
            $response = $this->agendaService->getStatusPagamento($request->query());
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
    public function searchRetorno(Request $request)
    {
        try {
            $params = $request->all();

            if (!isset($params['idEmpresa']) || !isset($params['id_cliente'])) {
                return response()->json(new ResponseErrorJsonDto("idEmpresa e id_cliente são obrigatórios"), 400);
            }

            $response = Pagination::build(
                $this->agendaService->searchRetorno($params),
                $params
            );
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
    public function searchById(Request $request)
    {
        try {
            $response = Pagination::build(
                $this->agendaService->searchById($request->query()),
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
    public function searchAgendaComanda(Request $request)
    {
        try {
            $response = Pagination::build(
                $this->agendaService->searchAgendaComanda($request->query()),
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
    public function searchCalendario(Request $request)
    {
        try {
            $response =  $this->agendaService->searchCalendario($request->query() ?? []);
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
    public function searchCalendarioById(Request $request)
    {
        try {
            $response =  $this->agendaService->searchCalendarioById($request->query() ?? []);
            return response()->json($response, 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e->getMessage()), 500);
        }
    }

    /**
     * Store a newly created resource in storage.
     *
     * @param  \App\Http\Requests\StoreAgendaRequest  $request
     * @return \Illuminate\Http\Response
     */
    public function create(StoreAgendaRequest $request)
    {
        DB::beginTransaction();

        try {
            $dados = $request->all(['id_servico', 'id_usuario', 'id_empresa', 'id_cliente', 'id_comanda', 'dt_servico', 'dt_criacao', 'dt_pagamento', 'id_forma_pagamento', 'status_servico', 'hr_servico', 'ds_servico', 'in_lembrete', 'in_lembrete24', 'in_confirmacao', 'referencia_pagamento']);
            $dados['id_empresa'] = AuthHelper::getCompanyId();
            $dados['dt_criacao'] = now(); // Salva a data atual

            if ($dados['status_servico'] === 'Pago') {
                $dados['dt_pagamento'] = now();
            }

            if (!empty($dados['dt_pagamento']) && $dados['dt_pagamento'] < now() && $dados['status_servico'] != 'Pago' && $dados['status_servico'] != 'Cancelada') {
                $dados['status_servico'] = 'Pago';
            }

            $this->validateOverlapAndCalculateEnd($dados);

            // Optimization: fetch service and user once
            if (!empty($dados['id_servico'])) {
                $dados['_servico_obj'] = Servico::find($dados['id_servico']);
            }
            if (!empty($dados['id_usuario'])) {
                $dados['_usuario_obj'] = Usuario::find($dados['id_usuario']);
            }

            $model = $this->agendaService->create($dados);

            $this->criarContaAPagarDaComissao($model, $dados);

            $this->criarContaAReceber($model, $dados);


            // Atualizar a agenda com o ID da comanda
            if (!$dados['id_comanda']) {

                $comanda = $this->criarComanda($model, $dados);

                $model->id_comanda = $comanda->id_comanda;
                $model->save();
            }


            $this->scheduledMessageService->sendTwoMessages($model);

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
     * Store a newly created resource in storage.
     *
     * @param  \App\Http\Requests\StoreAgendaRequest  $request
     * @return \Illuminate\Http\Response
     */
    public function create2(StoreAgendaRequest $request)
    {
        DB::beginTransaction();

        try {
            $dados = $request->all(['id_servico', 'id_usuario', 'id_empresa', 'id_cliente', 'id_comanda', 'dt_servico', 'dt_criacao', 'dt_pagamento', 'id_forma_pagamento', 'status_servico', 'hr_servico', 'ds_servico', 'in_lembrete', 'in_lembrete24', 'in_confirmacao', 'referencia_pagamento']);
            $dados['dt_criacao'] = now(); // Salva a data atual


            $cliente = null;
            $telefone = $request->input('tel_cliente');
            $id_empresa = $request->input('id_empresa');

            // Verificar se o cliente já existe com base no número de telefone
            if (!empty($telefone)) {
                $cliente = Cliente::where('tel_cliente', $telefone)
                    ->where('id_empresa', $id_empresa)
                    ->first();
            }

            // Se o cliente não existir, crie um novo
            if (!$cliente) {
                $dadosCliente = $request->only(['no_cliente', 'tel_cliente', 'id_empresa']);
                $dadosCliente['dt_criacao'] = now(); // Salva a data atual
                $cliente = Cliente::create($dadosCliente);
            }

            // Agora que temos o cliente, podemos usá-lo para criar a venda
            $dados['id_cliente'] = $cliente->id_cliente;

            $this->validateOverlapAndCalculateEnd($dados);

            // Optimization: fetch service and user once
            if (!empty($dados['id_servico'])) {
                $dados['_servico_obj'] = Servico::find($dados['id_servico']);
            }
            if (!empty($dados['id_usuario'])) {
                $dados['_usuario_obj'] = Usuario::find($dados['id_usuario']);
            }

            $model = $this->agendaService->create($dados);

            $this->criarContaAPagarDaComissao($model, $dados);

            $this->criarContaAReceber($model, $dados);

            $comanda = $this->criarComanda($model, $dados);

            // Atualizar a agenda com o ID da comanda
            $model->id_comanda = $comanda->id_comanda;
            $model->save();

            $this->scheduledMessageService->sendTwoMessages($model);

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
     * @param  \App\Models\Agenda  $agenda
     * @return \Illuminate\Http\Response
     */
    public function getById($id)
    {
        try {
            $model = $this->agendaService->getById($id);
            return response()->json($model, 200);
        } catch (Exception $e) {
            return response()->json(new ResponseErrorJsonDto($e), 500);
        }
    }

    /**
     * Update the specified resource in storage.
     *
     * @param  \App\Http\Requests\UpdateAgendaRequest  $request
     * @param  \App\Models\Agenda  $agenda
     * @return \Illuminate\Http\Response
     */
    public function update(UpdateAgendaRequest $request, Agenda $agenda)
    {
        DB::beginTransaction();

        try {

            $dados =  $request->all();

            if ($agenda->status_servico != $dados['status_servico'] && $request->input('status_servico') === 'Cancelada') {
                $this->atualizarStatusComissaoAgenda($agenda, $dados);
            }

            if ($agenda->status_servico != $dados['status_servico']) {
                $this->atualizarStatusContaAReceber($agenda, $dados);
            }


            if ($dados['status_servico'] === 'Pago') {
                $dados['dt_pagamento'] = now();
            }

            if (!empty($dados['dt_pagamento']) && $dados['dt_pagamento'] < now() && $dados['status_servico'] != 'Pago' && $dados['status_servico'] != 'Cancelada') {
                $dados['status_servico'] = 'Pago';
            }

            $this->validateOverlapAndCalculateEnd($dados, $agenda->id_agenda);

            $model = $this->agendaService->update($agenda, $dados);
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
     * Update the specified resource in storage.
     *
     * @param  \App\Http\Requests\UpdateAgendaRequest  $request
     * @param  \App\Models\Agenda  $agenda
     * @return \Illuminate\Http\Response
     */
    public function update2(UpdateAgendaRequest $request, Agenda $agenda)
    {
        DB::beginTransaction();

        try {

            $dados =  $request->all();

            // Variável para armazenar se o status foi atualizado para 'Cancelada'
            $statusAtualizadoParaCancelada = $agenda->status_servico != $dados['status_servico'] && $dados['status_servico'] === 'Cancelada';

            // Variável para armazenar se in_confirmacao foi atualizado para true
            $inConfirmacaoAtualizadoParaTrue = $agenda->in_confirmacao != $dados['in_confirmacao'] && $dados['in_confirmacao'] === true && $agenda->status_servico != 'Cancelada';

            if ($agenda->status_servico != $dados['status_servico'] && $request->input('status_servico') === 'Cancelada') {
                $this->atualizarStatusComissaoAgenda($agenda, $dados);
            }

            if ($agenda->status_servico != $dados['status_servico']) {
                $this->atualizarStatusContaAReceber($agenda, $dados);
            }

            $this->validateOverlapAndCalculateEnd($dados, $agenda->id_agenda);

            $model = $this->agendaService->update($agenda, $dados);


            // Envia a mensagem apropriada após a atualização
            if ($statusAtualizadoParaCancelada) {
                $this->scheduledMessageService->enviarMensagemCancelamento($agenda);
            } elseif ($inConfirmacaoAtualizadoParaTrue) {
                $this->scheduledMessageService->enviarMensagemConfirmacao($agenda);
            }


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
     * @param  \App\Models\Agenda  $agenda
     * @return \Illuminate\Http\Response
     */
    public function destroy(Agenda $agenda)
    {
        DB::beginTransaction();

        try {
            $this->agendaService->delete($agenda);

            if ($agenda->id_agenda) {
                // Deleta as entradas em Contas a Pagar e Contas a Receber com o mesmo ID de agenda
                ContasAPagar::where('id_agenda', $agenda->id)->delete();

                ContasAReceber::where('id_agenda', $agenda->id)->delete();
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
     * Cria uma conta a pagar da comissão do serviço.
     *
     * @param  \App\Models\Agenda  $agenda
     * @param  array  $dados
     * @return void
     */
    public function criarContaAPagarDaComissao(Agenda $agenda, array $dados)
    {
        if (isset($dados['id_usuario'])) {
            $servico = isset($dados['_servico_obj']) ? $dados['_servico_obj'] : Servico::findOrFail($dados['id_servico']);
            $usuario = isset($dados['_usuario_obj']) ? $dados['_usuario_obj'] : Usuario::findOrFail($dados['id_usuario']);

            $nomeServico = $servico->no_servico;
            $comissao = $servico->valor * ($usuario->comissao / 100);
            if ($comissao > 0) {
                ContasAPagar::create([
                    'no_conta_a_pagar' => 'Comissão - Serviço - ' . $nomeServico,
                    'id_empresa' => $dados['id_empresa'],
                    'status_pagamento' => "Pendente",
                    'id_agenda' => $agenda->id_agenda,
                    'vlr_total' => $comissao,
                    'dt_criacao' => $dados['dt_criacao'],
                ]);
            }
        }
    }


    /**
     * Atualiza o status da conta relacionado à agenda.
     *
     * @param  \App\Models\Agenda  $agenda
     * @param  array  $dados
     * @return void
     */
    private function atualizarStatusComissaoAgenda(Agenda $agenda, array $dados)
    {
        // Encontrar a agenda relacionada a esta conta
        $ContasAPagar = ContasAPagar::where('id_agenda', $agenda->id_agenda)->first();

        if ($ContasAPagar) {

            $ContasAPagar->status_pagamento = $dados['status_servico'];
            $ContasAPagar->save();
        }
    }


    /**
     * Cria uma conta a receber da agenda.
     *
     * @param  \App\Models\Agenda  $agenda
     * @param  array  $dados
     * @return void
     */
    public function criarContaAReceber(Agenda $agenda, array $dados)
    {
        $servico = isset($dados['_servico_obj']) ? $dados['_servico_obj'] : Servico::findOrFail($dados['id_servico']);

        $nomeServico = $servico->no_servico;

        $valorTotalAgenda = $servico->valor;

        if ($dados['status_servico'] === 'Agendado') {
            $dados['status_servico'] = 'Agendado';
        }

        ContasAReceber::create([
            'no_conta_a_receber' => 'Serviço - ' . $nomeServico,
            'id_empresa' => $dados['id_empresa'],
            'status_pagamento' => $dados['status_servico'],
            'id_agenda' => $agenda->id_agenda,
            'vlr_total' => $valorTotalAgenda,
            'dt_pagamento' => $dados['dt_pagamento'],
            'dt_criacao' => $dados['dt_criacao'],
        ]);
    }

    /**
     * Atualiza o status_pagamento da conta relacionado à agenda.
     *
     * @param  \App\Models\Agenda  $agenda
     * @param  array  $dados
     * @return void
     */
    private function atualizarStatusContaAReceber(Agenda $agenda, array $dados)
    {
        // Encontrar a conta a Receber relacionada a esta agenda
        $contaAReceber = ContasAReceber::where('id_agenda', $agenda->id_agenda)->first();

        if ($dados['status_servico'] === 'Agendado') {
            $dados['status_servico'] = 'Agendado';
        }

        if ($contaAReceber) {

            $contaAReceber->status_pagamento = $dados['status_servico'];
            $contaAReceber->dt_pagamento = $agenda->dt_pagamento;
            $contaAReceber->save();
        }
    }


    /**
     * Cria uma comanda para a agenda.
     *
     * @param  \App\Models\Agenda  $agenda
     * @param  array  $dados
     * @return \App\Models\Comandas
     */
    public function criarComanda(Agenda $agenda, array $dados)
    {
        $servico = isset($dados['_servico_obj']) ? $dados['_servico_obj'] : Servico::findOrFail($dados['id_servico']);

        $valorTotalAgenda = $servico->valor;

        $status = 'Aberta';

        if ($dados['status_servico'] === 'Agendado') {
            $dados['status_servico'] = 'Agendado';
        }

        return Comandas::create([
            'id_empresa' => $dados['id_empresa'],
            'id_usuario' => $dados['id_usuario'],
            'id_cliente' => $dados['id_cliente'],
            'status_pagamento' => $dados['status_servico'],
            'status' => $status,
            'vlr_total' => $valorTotalAgenda,
            'dt_pagamento' => $dados['dt_pagamento'],
            'dt_criacao' => $dados['dt_criacao'],
        ]);
    }

    /**
     * Valida choque de horarios e calcula a hora de fim
     *
     * @param array $dados
     * @param int|null $agendaIdToExclude
     * @return void
     * @throws \Exception
     */
    private function validateOverlapAndCalculateEnd(array &$dados, $agendaIdToExclude = null)
    {
        if (empty($dados['id_servico']) || empty($dados['hr_servico']) || empty($dados['id_usuario']) || empty($dados['dt_servico'])) {
            return;
        }

        $servico = Servico::findOrFail($dados['id_servico']);
        $tempoSegundos = 3600; // default 1 hour
        if (!empty($servico->ds_tempo)) {
            $tempoParts = explode(':', $servico->ds_tempo);
            if (count($tempoParts) >= 2) {
                $tempoSegundos = ($tempoParts[0] * 3600) + ($tempoParts[1] * 60) + (isset($tempoParts[2]) ? $tempoParts[2] : 0);
            }
        }
        $hr_fim = \Carbon\Carbon::parse($dados['hr_servico'])->addSeconds($tempoSegundos)->format('H:i:s');
        $dados['hr_fim'] = $hr_fim;

        $hr_servico = \Carbon\Carbon::parse($dados['hr_servico'])->format('H:i:s');

        $query = Agenda::where('id_usuario', $dados['id_usuario'])
            ->whereDate('dt_servico', $dados['dt_servico'])
            ->where('status_servico', '!=', 'Cancelada')
            ->where(function ($q) use ($hr_servico, $hr_fim) {
                $driver = DB::connection()->getDriverName();
                $q->where('hr_servico', '<', $hr_fim);
                if ($driver === 'pgsql') {
                    $q->whereRaw("COALESCE(hr_fim, hr_servico::time + interval '1 hour') > ?", [$hr_servico]);
                } else {
                    $q->whereRaw("COALESCE(hr_fim, ADDTIME(hr_servico, '01:00:00')) > ?", [$hr_servico]);
                }
            });

        if ($agendaIdToExclude) {
            $query->where('id_agenda', '!=', $agendaIdToExclude);
        }

        if ($query->exists()) {
            throw new Exception('O profissional já possui um agendamento que conflita com este horário.');
        }
    }
}
