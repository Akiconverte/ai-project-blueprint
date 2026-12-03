<?php

namespace App\Repositories;

use App\Interfaces\AgendaServiceInterface;
use App\Models\Agenda;
use App\Models\BloquearAgenda;
use App\Models\HorariosFuncionarios;
use App\Models\Servico;
use Carbon\Carbon;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;


/**
 * Class Repository.
 */
class AgendaRepository extends BaseRepository implements AgendaServiceInterface
{
    protected $agenda;

    public function __construct(Agenda $agenda)
    {
        $this->agenda = $agenda;
        parent::__construct($agenda);
    }


    public function search(array $attributes)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->agenda->query()
            ->select('agenda.*', 'cliente.no_cliente', 'usuario.no_usuario', 'servicos.no_servico', 'servicos.ds_tempo', 'servicos.valor', 'forma_pagamento.no_forma_pagamento')
            ->from('agenda')
            ->leftJoin('servicos', 'agenda.id_servico', '=', 'servicos.id_servico')
            ->leftJoin('cliente', 'agenda.id_cliente', '=', 'cliente.id_cliente')
            ->leftJoin('usuario', 'agenda.id_usuario', '=', 'usuario.id_usuario')
            ->leftJoin('forma_pagamento', 'agenda.id_forma_pagamento', '=', 'forma_pagamento.id_forma_pagamento')
            ->where('agenda.id_empresa', $companyId)
            ->orderBy('agenda.id_agenda', 'desc');

        if (isset($attributes['filtroSelecionado']) && isset($attributes['filtroPesquisa'])) {
            $filtroSelecionado = $attributes['filtroSelecionado'];
            $filtroPesquisa = $attributes['filtroPesquisa'];
            $query = $this->applyFilter($query, $filtroSelecionado, $filtroPesquisa);
        }

        return $query;
    }

    public function searchRetorno(array $attributes)
    {
        if (!isset($attributes['idEmpresa']) || !isset($attributes['id_cliente'])) {
            throw new \InvalidArgumentException("idEmpresa e id_cliente são obrigatórios.");
        }

        $companyId = $attributes['idEmpresa'];
        $idCliente = $attributes['id_cliente'];
        $query = $this->agenda->query()
            ->select('agenda.id_agenda', 'agenda.hr_servico', 'agenda.dt_servico', 'agenda.status_servico', 'agenda.in_confirmacao', 'cliente.no_cliente', 'usuario.no_usuario', 'servicos.no_servico', 'servicos.ds_tempo', 'servicos.valor')
            ->from('agenda')
            ->leftJoin('servicos', 'agenda.id_servico', '=', 'servicos.id_servico')
            ->leftJoin('cliente', 'agenda.id_cliente', '=', 'cliente.id_cliente')
            ->leftJoin('usuario', 'agenda.id_usuario', '=', 'usuario.id_usuario')
            ->leftJoin('forma_pagamento', 'agenda.id_forma_pagamento', '=', 'forma_pagamento.id_forma_pagamento')
            ->where('agenda.id_empresa', $companyId)
            ->where('agenda.id_cliente', $idCliente)
            ->orderBy('agenda.id_agenda', 'desc');

        return $query;
    }

    public function searchById(array $attributes)
    {
        $companyId = Auth::user()->id_empresa;
        $idUsuario = Auth::user()->id_usuario;
        $query = $this->agenda->query()
            ->select('agenda.*', 'cliente.no_cliente', 'usuario.no_usuario', 'servicos.no_servico', 'servicos.ds_tempo', 'servicos.valor', 'forma_pagamento.no_forma_pagamento')
            ->from('agenda')
            ->leftJoin('servicos', 'agenda.id_servico', '=', 'servicos.id_servico')
            ->leftJoin('cliente', 'agenda.id_cliente', '=', 'cliente.id_cliente')
            ->leftJoin('usuario', 'agenda.id_usuario', '=', 'usuario.id_usuario')
            ->leftJoin('forma_pagamento', 'agenda.id_forma_pagamento', '=', 'forma_pagamento.id_forma_pagamento')
            ->where('agenda.id_empresa', $companyId)
            ->where('agenda.id_usuario', $idUsuario)
            ->orderBy('agenda.id_agenda', 'desc');

        if (isset($attributes['filtroSelecionado']) && isset($attributes['filtroPesquisa'])) {
            $filtroSelecionado = $attributes['filtroSelecionado'];
            $filtroPesquisa = $attributes['filtroPesquisa'];
            $query = $this->applyFilter($query, $filtroSelecionado, $filtroPesquisa);
        }

        return $query;
    }

    private function applyFilter($query, $filtroSelecionado, $filtroPesquisa)
    {
        switch ($filtroSelecionado) {
            case 'cliente':
                return $query->where('cliente.no_cliente', 'ilike', '%' . $filtroPesquisa . '%');
            case 'servico':
                return $query->where('servicos.no_servico', 'ilike', '%' . $filtroPesquisa . '%');
            case 'usuario':
                return $query->where('usuario.no_usuario', 'ilike', '%' . $filtroPesquisa . '%');
            case 'status':
                return $query->where('agenda.status_servico', 'ilike', '%' . $filtroPesquisa . '%');
            case 'dtPagamento':
                return $query->where('agenda.dt_pagamento', 'ilike', '%' . $filtroPesquisa . '%');
            case 'dtServico':
                return $query->where('agenda.dt_servico', 'ilike', '%' . $filtroPesquisa . '%');
            case 'id_transacao':
                return $query->where(function ($query) use ($filtroPesquisa) {
                    $query->where('agenda.id_agenda', $filtroPesquisa);
                });
            case 'comanda':
                return $query->where(function ($query) use ($filtroPesquisa) {
                    $query->where('agenda.id_comanda', $filtroPesquisa);
                });
            default:
                return $query;
        }
    }


    public function searchAgendaComanda(array $attributes)
    {
        $companyId = Auth::user()->id_empresa;
        $idComanda = $attributes['id_comanda'];
        $query = $this->agenda->query()
            ->select('agenda.*', 'cliente.no_cliente', 'usuario.no_usuario', 'servicos.no_servico', 'servicos.ds_tempo', 'servicos.valor')
            ->from('agenda')
            ->leftJoin('servicos', 'agenda.id_servico', '=', 'servicos.id_servico')
            ->leftJoin('cliente', 'agenda.id_cliente', '=', 'cliente.id_cliente')
            ->leftJoin('usuario', 'agenda.id_usuario', '=', 'usuario.id_usuario')
            ->where('agenda.id_empresa', $companyId)
            ->where('agenda.id_comanda', $idComanda)
            ->where('agenda.status_servico', '!=', 'Cancelada')
            ->orderBy('agenda.id_agenda', 'desc');

        return $query;
    }

    public function searchCalendario(array $attributes)
    {

        $companyId = Auth::user()->id_empresa;
        $query = $this->agenda->query()
            ->select('agenda.*', 'cliente.no_cliente', 'usuario.no_usuario', 'servicos.no_servico', 'servicos.ds_tempo', 'servicos.valor')
            ->from('agenda')
            ->leftJoin('servicos', 'agenda.id_servico', '=', 'servicos.id_servico')
            ->leftJoin('cliente', 'agenda.id_cliente', '=', 'cliente.id_cliente')
            ->leftJoin('usuario', 'agenda.id_usuario', '=', 'usuario.id_usuario')
            ->where('agenda.id_empresa', $companyId)
            ->whereDate('agenda.dt_servico', '=', $attributes['dataFiltro'])
            ->orderBy('agenda.id_agenda', 'desc');

        return $query->get();
    }

    public function searchCalendarioById(array $attributes)
    {
        $companyId = Auth::user()->id_empresa;
        $idUsuario = Auth::user()->id_usuario;
        $query = $this->agenda->query()
            ->select('agenda.*', 'cliente.no_cliente', 'usuario.no_usuario', 'servicos.no_servico', 'servicos.ds_tempo', 'servicos.valor')
            ->from('agenda')
            ->leftJoin('servicos', 'agenda.id_servico', '=', 'servicos.id_servico')
            ->leftJoin('cliente', 'agenda.id_cliente', '=', 'cliente.id_cliente')
            ->leftJoin('usuario', 'agenda.id_usuario', '=', 'usuario.id_usuario')
            ->where('agenda.id_empresa', $companyId)
            ->where('agenda.id_usuario', $idUsuario)
            ->whereDate('agenda.dt_servico', '=', $attributes['dataFiltro'])
            ->orderBy('agenda.id_agenda', 'desc');

        return $query->get();
    }



    public function getAll()
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->agenda->query()
            ->select('agenda.*')
            ->from('agenda')
            ->where('id_empresa', $companyId)
            ->orderBy('id_agenda', 'desc');
        return $query->get();
    }


    public function getData(array $attributes)
    {
        $companyId = $attributes['id_empresa'] ?? Auth::user()->id_empresa;
        $selectedDate = $attributes['formattedDate'];
        Carbon::setLocale('pt');
        $dayOfWeek = strtolower(Carbon::parse($selectedDate)->translatedFormat('l'));
        $idUsuario = $attributes['idUsuario'];
        $idServico = $attributes['idServico'];


        $bloqueioAgenda = BloquearAgenda::query()
            ->select('dt_servico', 'horario_inicio', 'horario_fim')
            ->where('id_empresa', $companyId)
            ->where('id_usuario', $idUsuario)
            ->where('dt_servico', $selectedDate)
            ->first();

        // Obter todos os horários ocupados para o usuário na data selecionada
        $horariosOcupados = $this->agenda->query()
            ->select('hr_servico', 'id_servico')
            ->where('id_empresa', $companyId)
            ->where('id_usuario', $idUsuario)
            ->where('dt_servico', $selectedDate)
            ->get();

        // Log::info('horariosOcupados: ' . json_encode($horariosOcupados));

        $horariosFuncionario = HorariosFuncionarios::query()
            ->select('horario_inicio', 'horario_fim', 'horario_almoco_inicio', 'horario_almoco_fim')
            ->where('id_empresa', $companyId)
            ->where('id_usuario', $idUsuario)
            ->whereRaw('LOWER(dia_semana) = ?', [$dayOfWeek])
            ->first();

        if (!$horariosFuncionario) {
            return ['mensagem' => 'Nenhum horário disponível encontrado para este funcionário nesta data'];
        }

        // Determinar os horários disponíveis considerando os horários ocupados, os horários de almoço e o tempo necessário para cada serviço
        $horariosDisponiveis = [];
        $horarioInicio = strtotime($horariosFuncionario->horario_inicio);
        $horarioFim = strtotime($horariosFuncionario->horario_fim);
        $horarioAlmocoInicio = strtotime($horariosFuncionario->horario_almoco_inicio);
        $horarioAlmocoFim = strtotime($horariosFuncionario->horario_almoco_fim);

        if ($bloqueioAgenda) {
            $horarioBloqueioInicio = strtotime($bloqueioAgenda->horario_inicio);
            $horarioBloqueioFim = strtotime($bloqueioAgenda->horario_fim);
        }

        $tempoServico = Servico::query()->select('ds_tempo')->where('id_servico', $idServico)->first()->ds_tempo;

        // Pré-carregar os tempos dos serviços para evitar queries N+1 dentro do loop
        $idServicosOcupados = $horariosOcupados->pluck('id_servico')->unique()->toArray();
        $servicosTempos = Servico::query()
            ->whereIn('id_servico', $idServicosOcupados)
            ->pluck('ds_tempo', 'id_servico')
            ->toArray();

        // Iterar sobre cada intervalo de horário disponível
        while ($horarioInicio < $horarioFim) {
            // Verificar se o horário está dentro do horário de almoço
            if ($bloqueioAgenda && $horarioInicio >= $horarioBloqueioInicio && $horarioInicio < $horarioBloqueioFim) {
                // Se ultrapassa, ajustar o horário de início para após o intervalo de bloqueio
                $horarioInicio = $horarioBloqueioFim;
            }

            $horarioFimServico = $horarioInicio + ($tempoServico * 60);

            // Verificar se o horário de término do serviço ultrapassa o horário de almoço
            if ($horarioFimServico > $horarioAlmocoInicio && $horarioInicio < $horarioAlmocoFim) {
                // Se ultrapassa, ajustar o horário de início para após o horário de almoço
                $horarioInicio = $horarioAlmocoFim;
            }

            // Verificar se o horário de término do serviço ultrapassa o horário de fim do expediente
            if ($horarioFimServico > $horarioFim) {
                break; // Se ultrapassar, sair do loop
            }

            // Verificar se o intervalo de horário disponível se sobrepõe a algum horário ocupado
            $horarioDisponivel = true;
            foreach ($horariosOcupados as $horarioOcupado) {
                $idServicoHorarioOcupado = $horarioOcupado->id_servico;
                $tempoServicoAgenda = $servicosTempos[$idServicoHorarioOcupado] ?? 0;

                $horarioInicioOcupado = strtotime($horarioOcupado->hr_servico);
                $horarioFimOcupado = strtotime("+$tempoServicoAgenda minutes", $horarioInicioOcupado);
                if (($horarioInicio >= $horarioInicioOcupado && $horarioInicio < $horarioFimOcupado) || ($horarioFimServico > $horarioInicioOcupado && $horarioFimServico <= $horarioFimOcupado)) {
                    $horarioDisponivel = false;
                    break;
                }
            }

            // Se o intervalo de horário estiver disponível, adicioná-lo à lista de horários disponíveis
            if ($horarioDisponivel) {
                $horariosDisponiveis[] = [
                    'hora' => date('H', $horarioInicio),
                    'minuto' => date('i', $horarioInicio)
                ];
            }

            // Avançar para o próximo horário considerando o intervalo do serviço
            $horarioInicio += $tempoServico * 60;
        }

        // Retornar os horários disponíveis
        return $horariosDisponiveis;
    }

    public function searchEmp(array $attributes)
    {
        $companyId = $attributes['idEmpresa'];
        $selectedDate = $attributes['formattedDate'];

        $formattedDate = Carbon::parse($selectedDate)->format('Y-m-d');

        Carbon::setLocale('pt');
        $dayOfWeek = strtolower(Carbon::parse($formattedDate)->translatedFormat('l'));
        $idUsuario = $attributes['idUsuario'];
        $idServico = $attributes['idServico'];

        $bloqueioAgenda = BloquearAgenda::query()
            ->select('dt_servico', 'horario_inicio', 'horario_fim')
            ->where('id_empresa', $companyId)
            ->where('id_usuario', $idUsuario)
            ->where('dt_servico', $formattedDate)
            ->first();

        // Obter todos os horários ocupados para o usuário na data selecionada
        $horariosOcupados = $this->agenda->query()
            ->select('hr_servico', 'id_servico')
            ->where('id_empresa', $companyId)
            ->where('id_usuario', $idUsuario)
            ->where('dt_servico', $formattedDate)
            ->get();

        // Log::info('horariosOcupados: ' . json_encode($horariosOcupados));

        $horariosFuncionario = HorariosFuncionarios::query()
            ->select('horario_inicio', 'horario_fim', 'horario_almoco_inicio', 'horario_almoco_fim')
            ->where('id_empresa', $companyId)
            ->where('id_usuario', $idUsuario)
            ->whereRaw('LOWER(dia_semana) = ?', [$dayOfWeek])
            ->first();

        if (!$horariosFuncionario) {
            return ['mensagem' => 'Nenhum horário disponível encontrado para este funcionário nesta data'];
        }

        // Determinar os horários disponíveis considerando os horários ocupados, os horários de almoço e o tempo necessário para cada serviço
        $horariosDisponiveis = [];
        $horarioInicio = strtotime($horariosFuncionario->horario_inicio);
        $horarioFim = strtotime($horariosFuncionario->horario_fim);
        $horarioAlmocoInicio = strtotime($horariosFuncionario->horario_almoco_inicio);
        $horarioAlmocoFim = strtotime($horariosFuncionario->horario_almoco_fim);

        if ($bloqueioAgenda) {
            $horarioBloqueioInicio = strtotime($bloqueioAgenda->horario_inicio);
            $horarioBloqueioFim = strtotime($bloqueioAgenda->horario_fim);
        }

        $tempoServico = Servico::query()->select('ds_tempo')->where('id_servico', $idServico)->first()->ds_tempo;

        // Pré-carregar os tempos dos serviços para evitar queries N+1 dentro do loop
        $idServicosOcupados = $horariosOcupados->pluck('id_servico')->unique()->toArray();
        $servicosTempos = Servico::query()
            ->whereIn('id_servico', $idServicosOcupados)
            ->pluck('ds_tempo', 'id_servico')
            ->toArray();

        // Iterar sobre cada intervalo de horário disponível
        while ($horarioInicio < $horarioFim) {


            $dataAtual = date('d-m-Y');
            // Verificar se a data selecionada é a data atual
            if ($formattedDate == $dataAtual) {
                // Obter a hora atual
                $horaAtual = strtotime(date('H:i'));

                // Filtrar os horários disponíveis para remover os horários que já passaram
                $horariosDisponiveis = array_filter($horariosDisponiveis, function ($horario) use ($horaAtual) {
                    // Obter o timestamp do horário disponível
                    $horarioDisponivel = strtotime($horario['hora'] . ':' . $horario['minuto']);


                    // Verificar se o horário disponível é posterior ao horário atual
                    return $horarioDisponivel > $horaAtual;
                });
            }

            // Verificar se o horário está dentro do horário de almoço
            if ($bloqueioAgenda && $horarioInicio >= $horarioBloqueioInicio && $horarioInicio < $horarioBloqueioFim) {
                // Se ultrapassa, ajustar o horário de início para após o intervalo de bloqueio
                $horarioInicio = $horarioBloqueioFim;
            }



            $horarioFimServico = $horarioInicio + ($tempoServico * 60);

            // Verificar se o horário de término do serviço ultrapassa o horário de almoço
            if ($horarioFimServico > $horarioAlmocoInicio && $horarioInicio < $horarioAlmocoFim) {
                // Se ultrapassa, ajustar o horário de início para após o horário de almoço
                $horarioInicio = $horarioAlmocoFim;
            }

            // Verificar se o horário de término do serviço ultrapassa o horário de fim do expediente
            if ($horarioFimServico > $horarioFim) {
                break; // Se ultrapassar, sair do loop
            }

            // Verificar se o intervalo de horário disponível se sobrepõe a algum horário ocupado
            $horarioDisponivel = true;
            foreach ($horariosOcupados as $horarioOcupado) {

                $idServicoHorarioOcupado = $horarioOcupado->id_servico;
                $tempoServicoAgenda = $servicosTempos[$idServicoHorarioOcupado] ?? 0;

                $horarioInicioOcupado = strtotime($horarioOcupado->hr_servico);
                $horarioFimOcupado = strtotime("+$tempoServicoAgenda minutes", $horarioInicioOcupado);

                if (($horarioInicio >= $horarioInicioOcupado && $horarioInicio < $horarioFimOcupado) || ($horarioFimServico > $horarioInicioOcupado && $horarioFimServico <= $horarioFimOcupado)) {
                    $horarioDisponivel = false;
                    break;
                }
            }



            // Se o intervalo de horário estiver disponível, adicioná-lo à lista de horários disponíveis
            if ($horarioDisponivel) {
                $horariosDisponiveis[] = [
                    'hora' => date('H', $horarioInicio),
                    'minuto' => date('i', $horarioInicio)
                ];
            }

            // Avançar para o próximo horário considerando o intervalo do serviço
            $horarioInicio += $tempoServico * 60;
        }

        // Retornar os horários disponíveis
        return $horariosDisponiveis;
    }


    public function getById($id)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->agenda->query()
            ->select('agenda.*')
            ->from('agenda')
            ->where('id_empresa', $companyId)
            ->where('id_agenda', $id)
            ->first();
        return $query;
    }

    public function getStatusPagamento(array $attributes)
    {
        $companyId = $attributes['idEmpresa'];
        $idAgenda = $attributes['idAgenda'];
        $query = $this->agenda->query()
            ->select('agenda.id_agenda', 'agenda.status_servico')
            ->from('agenda')
            ->where('id_empresa', $companyId)
            ->where('id_agenda', $idAgenda)
            ->first();
        return $query;
    }
}
