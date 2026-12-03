<?php
 
namespace App\Services;
 
use App\Models\Empresa;
use App\Models\Servico;
use App\Models\Usuario;
use App\Models\Cliente;
use App\Models\WhatsappSession;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
 
class BotService
{
    protected $evolutionService;
 
    public function __construct(EvolutionApiService $evolutionService)
    {
        $this->evolutionService = $evolutionService;
    }
 
    /**
     * Processa a mensagem recebida pelo webhook.
     */
    public function handleMessage(Empresa $empresa, string $from, string $text)
    {
        if (!$empresa->in_bot_ativo) {
            // O bot está desligado, não responde.
            return;
        }
 
        // Recupera ou cria a sessão do whatsapp
        $session = WhatsappSession::firstOrCreate(
            ['id_empresa' => $empresa->id_empresa, 'telefone' => $from],
            ['estado_atual' => 'inicio', 'dados_temporarios' => []]
        );

        // Expira sessões inativas por mais de 15 minutos
        if ($session->updated_at && Carbon::parse($session->updated_at)->addMinutes(15)->isPast()) {
            $session->estado_atual = 'inicio';
            $session->dados_temporarios = [];
            $session->save();
        }
 
        $text = trim($text);
        $textLower = mb_strtolower($text);

        // Palavras de escape para sair de travamentos e retornar ao início
        $escapeWords = ['sair', 'reseta', 'resetar', 'recomecar', 'recomeçar', 'menu', 'inicio', 'início', 'cancelar'];
        if (in_array($textLower, $escapeWords) && $session->estado_atual !== 'aguardando_nome') {
            $this->resetSession($session);
            $this->sendMessage($empresa, $from, "Tudo bem! Vamos voltar ao início.");
            $this->handleEstadoInicio($empresa, $session, "");
            return;
        }
 
        // Roteador de Estados
        switch ($session->estado_atual) {
            case 'aguardando_nome':
                $this->handleEstadoAguardandoNome($empresa, $session, $text);
                break;
            case 'inicio':
                $this->handleEstadoInicio($empresa, $session, $text);
                break;
            case 'aguardando_servico':
                $this->handleEstadoAguardandoServico($empresa, $session, $text);
                break;
            case 'aguardando_profissional':
                $this->handleEstadoAguardandoProfissional($empresa, $session, $text);
                break;
            case 'aguardando_data':
                $this->handleEstadoAguardandoData($empresa, $session, $text);
                break;
            case 'aguardando_hora':
                $this->handleEstadoAguardandoHora($empresa, $session, $text);
                break;
            case 'cancelar_agendamento':
                $this->handleEstadoCancelarAgendamento($empresa, $session, $text);
                break;
            default:
                // Se bugou, reseta.
                $this->resetSession($session);
                $this->sendMessage($empresa, $from, "Desculpe, me perdi. Vamos recomeçar!");
                $this->handleEstadoInicio($empresa, $session, "");
                break;
        }
    }
 
    private function getClienteByTelefone(Empresa $empresa, string $telefone)
    {
        $telefoneLimpo = preg_replace('/\D/', '', $telefone);
        if (str_starts_with($telefoneLimpo, '55')) {
            $telefoneLimpo = substr($telefoneLimpo, 2);
        }

        if (strlen($telefoneLimpo) >= 10) {
            $ddd = substr($telefoneLimpo, 0, 2);
            $sufixo = substr($telefoneLimpo, -8);
            
            return Cliente::where('id_empresa', $empresa->id_empresa)
                ->where(function ($query) use ($ddd, $sufixo) {
                    $query->where('tel_cliente', 'like', "{$ddd}%{$sufixo}")
                          ->orWhere('tel_cliente', 'like', "%{$sufixo}");
                })
                ->first();
        }

        return Cliente::where('id_empresa', $empresa->id_empresa)
            ->where('tel_cliente', 'like', "%{$telefoneLimpo}")
            ->first();
    }
 
    private function handleEstadoAguardandoNome(Empresa $empresa, WhatsappSession $session, string $text)
    {
        if (strlen($text) < 3) {
            $this->sendMessage($empresa, $session->telefone, "Por favor, digite seu nome completo para continuarmos.");
            return;
        }
 
        $telefoneLimpo = preg_replace('/\D/', '', $session->telefone);
        if (str_starts_with($telefoneLimpo, '55')) {
            $telefoneLimpo = substr($telefoneLimpo, 2);
        }
 
        $cliente = Cliente::create([
            'id_empresa' => $empresa->id_empresa,
            'no_cliente' => $text,
            'tel_cliente' => $telefoneLimpo,
            'status' => '1',
        ]);
 
        $this->sendMessage($empresa, $session->telefone, "Muito prazer, {$text}!");
 
        $session->estado_atual = 'inicio';
        $session->save();
        $this->handleEstadoInicio($empresa, $session, "");
    }
 
    private function handleEstadoInicio(Empresa $empresa, WhatsappSession $session, string $text)
    {
        $cliente = $this->getClienteByTelefone($empresa, $session->telefone);
 
        if (!$cliente) {
            $session->estado_atual = 'aguardando_nome';
            $session->save();
            $this->sendMessage($empresa, $session->telefone, "Olá! Percebi que esta é a sua primeira vez agendando por aqui! \n\nQual é o seu nome completo?");
            return;
        }
 
        // Se a pessoa digitou "1"
        if ($text === '1') {
            $servicos = Servico::where('id_empresa', $empresa->id_empresa)->where('in_ativo', 1)->get();
            
            if ($servicos->isEmpty()) {
                $this->sendMessage($empresa, $session->telefone, "Poxa, no momento não temos serviços cadastrados. Tente mais tarde!");
                $this->resetSession($session);
                return;
            }
 
            $msg = "Muito prazer, {$cliente->no_cliente}! Qual serviço você deseja agendar hoje?\n\n";
            $mapa = [];
            $contador = 1;
 
            foreach ($servicos as $servico) {
                $valorFmt = number_format($servico->valor, 2, ',', '.');
                $msg .= "*$contador* - {$servico->no_servico} (R$ {$valorFmt})\n";
                $mapa[$contador] = $servico->id_servico;
                $contador++;
            }
 
            $session->estado_atual = 'aguardando_servico';
            $session->dados_temporarios = ['mapa_servicos' => $mapa];
            $session->save();
 
            $this->sendMessage($empresa, $session->telefone, $msg);
            return;
        }
 
        // Se a pessoa digitou "2"
        if ($text === '2') {
            $hoje = Carbon::now()->format('Y-m-d');
            $agora = Carbon::now()->format('H:i');
            
            // Busca os agendamentos futuros não cancelados deste cliente
            $agendamentos = DB::table('agenda')
                ->join('servicos', 'agenda.id_servico', '=', 'servicos.id_servico')
                ->where('agenda.id_empresa', $empresa->id_empresa)
                ->where('agenda.id_cliente', $cliente->id_cliente)
                ->where('agenda.status_servico', '!=', 'Cancelada')
                ->where(function ($query) use ($hoje, $agora) {
                    $query->where('agenda.dt_servico', '>', $hoje)
                          ->orWhere(function ($q) use ($hoje, $agora) {
                              $q->where('agenda.dt_servico', '=', $hoje)
                                ->where('agenda.hr_servico', '>', $agora);
                          });
                })
                ->orderBy('agenda.dt_servico')
                ->orderBy('agenda.hr_servico')
                ->get(['agenda.id_agenda', 'agenda.dt_servico', 'agenda.hr_servico', 'servicos.no_servico']);
            
            if ($agendamentos->isEmpty()) {
                $this->sendMessage($empresa, $session->telefone, "Você não possui agendamentos futuros.\n\nDigite *1* se quiser marcar um novo horário.");
                $this->resetSession($session);
                return;
            }
 
            $msg = "Aqui estão seus agendamentos futuros:\n\n";
            $mapa = [];
            $contador = 1;
 
            foreach ($agendamentos as $agenda) {
                $dataFmt = Carbon::parse($agenda->dt_servico)->format('d/m');
                $horaFmt = Carbon::parse($agenda->hr_servico)->format('H:i');
                $msg .= "*$contador* - {$agenda->no_servico} ($dataFmt às $horaFmt)\n";
                $mapa[$contador] = $agenda->id_agenda;
                $contador++;
            }
            
            $msg .= "\nDigite o número do agendamento que deseja cancelar, ou digite *0* para voltar ao menu inicial.";
 
            $session->estado_atual = 'cancelar_agendamento';
            $session->dados_temporarios = ['mapa_agendamentos' => $mapa];
            $session->save();
 
            $this->sendMessage($empresa, $session->telefone, $msg);
            return;
        }
 
        // Saudação Inicial
        $saudacao = "Olá, {$cliente->no_cliente}! Sou a assistente virtual da *{$empresa->no_empresa}*.\n\nComo posso te ajudar hoje?\n\n*1* - Agendar Horário\n*2* - Meus Agendamentos";
        
        $session->estado_atual = 'inicio';
        $session->save();
 
        $this->sendMessage($empresa, $session->telefone, $saudacao);
    }
 
    private function handleEstadoAguardandoServico(Empresa $empresa, WhatsappSession $session, string $text)
    {
        $dados = $session->dados_temporarios;
        $mapa = $dados['mapa_servicos'] ?? [];
 
        if (empty($mapa)) {
            $this->sendMessage($empresa, $session->telefone, "Ops, a sua sessão expirou. Vamos reiniciar o atendimento!");
            $this->resetSession($session);
            $this->handleEstadoInicio($empresa, $session, "");
            return;
        }

        if (!array_key_exists($text, $mapa)) {
            $this->sendMessage($empresa, $session->telefone, "Opção inválida. Por favor, digite o *número* correspondente ao serviço desejado.");
            return;
        }
 
        $idServico = $mapa[$text];
        $dados['id_servico'] = $idServico;
 
        // Buscar profissionais vinculados a este serviço
        $profissionais = DB::table('servico_usuario')
            ->join('usuario', 'servico_usuario.id_usuario', '=', 'usuario.id_usuario')
            ->where('servico_usuario.id_servico', $idServico)
            ->where('servico_usuario.id_empresa', $empresa->id_empresa)
            ->where('usuario.in_ativo', true)
            ->get(['usuario.id_usuario', 'usuario.no_usuario']);
 
        if ($profissionais->isEmpty()) {
            // Fallback: qualquer profissional ativo da empresa
            $profissionais = Usuario::where('id_empresa', $empresa->id_empresa)
                ->where('in_ativo', true)
                ->get(['id_usuario', 'no_usuario']);
        }
 
        if ($profissionais->isEmpty()) {
            $this->sendMessage($empresa, $session->telefone, "Desculpe, não encontramos profissionais ativos no momento para este serviço.");
            $this->resetSession($session);
            return;
        }
 
        $msg = "Ótima escolha! Com qual de nossas profissionais você gostaria de realizar o atendimento?\n\n";
        $msg .= "*1* - Tanto faz (Qualquer profissional disponível)\n";
        
        $mapaProf = [];
        $mapaProf[1] = 'tanto_faz';
        
        $contador = 2;
        foreach ($profissionais as $prof) {
            $msg .= "*$contador* - {$prof->no_usuario}\n";
            $mapaProf[$contador] = $prof->id_usuario;
            $contador++;
        }
 
        $dados['mapa_profissionais'] = $mapaProf;
        $session->estado_atual = 'aguardando_profissional';
        $session->dados_temporarios = $dados;
        $session->save();
 
        $this->sendMessage($empresa, $session->telefone, $msg);
    }
 
    private function handleEstadoAguardandoProfissional(Empresa $empresa, WhatsappSession $session, string $text)
    {
        $dados = $session->dados_temporarios;
        $mapa = $dados['mapa_profissionais'] ?? [];
 
        if (empty($mapa)) {
            $this->sendMessage($empresa, $session->telefone, "Ops, a sua sessão expirou. Vamos reiniciar o atendimento!");
            $this->resetSession($session);
            $this->handleEstadoInicio($empresa, $session, "");
            return;
        }

        if (!array_key_exists($text, $mapa)) {
            $this->sendMessage($empresa, $session->telefone, "Opção inválida. Por favor, digite o *número* correspondente ao profissional desejado.");
            return;
        }
 
        $profissionalEscolhido = $mapa[$text];
        $dados['id_usuario'] = $profissionalEscolhido;
 
        $msg = "Certo! Para qual dia você prefere agendar?\n\n";
        $msg .= "*1* - Hoje\n";
        $msg .= "*2* - Amanhã\n";
        $msg .= "*3* - Depois de Amanhã\n";
 
        $session->estado_atual = 'aguardando_data';
        $session->dados_temporarios = $dados;
        $session->save();
 
        $this->sendMessage($empresa, $session->telefone, $msg);
    }
 
    private function handleEstadoAguardandoData(Empresa $empresa, WhatsappSession $session, string $text)
    {
        $data = null;
        if ($text === '1') $data = Carbon::now();
        if ($text === '2') $data = Carbon::now()->addDay();
        if ($text === '3') $data = Carbon::now()->addDays(2);
 
        if (!$data) {
            $this->sendMessage($empresa, $session->telefone, "Opção inválida. Digite:\n*1* para Hoje\n*2* para Amanhã\n*3* para Depois");
            return;
        }
 
        $dados = $session->dados_temporarios;
        $idServico = $dados['id_servico'];
        $idUsuarioEscolhido = $dados['id_usuario'];
 
        if ($idUsuarioEscolhido === 'tanto_faz') {
            $profissionaisIds = DB::table('servico_usuario')
                ->join('usuario', 'servico_usuario.id_usuario', '=', 'usuario.id_usuario')
                ->where('servico_usuario.id_servico', $idServico)
                ->where('servico_usuario.id_empresa', $empresa->id_empresa)
                ->where('usuario.in_ativo', true)
                ->pluck('usuario.id_usuario')
                ->toArray();
            if (empty($profissionaisIds)) {
                $profissionaisIds = Usuario::where('id_empresa', $empresa->id_empresa)
                    ->where('in_ativo', true)
                    ->pluck('id_usuario')
                    ->toArray();
            }
        } else {
            $profissionaisIds = [$idUsuarioEscolhido];
        }
 
        $agendaService = app(\App\Services\AgendaService::class);
        $todosHorarios = [];
 
        foreach ($profissionaisIds as $idProf) {
            try {
                $res = $agendaService->getData([
                    'id_empresa' => $empresa->id_empresa,
                    'formattedDate' => $data->format('Y-m-d'),
                    'idUsuario' => $idProf,
                    'idServico' => $idServico
                ]);
                
                if (is_array($res)) {
                    foreach ($res as $slot) {
                        $timeStr = "{$slot['hora']}:{$slot['minuto']}";
                        $todosHorarios[$timeStr][] = $idProf;
                    }
                }
            } catch (\Throwable $e) {
                // Ignora erros individuais de escala de funcionários
            }
        }
 
        ksort($todosHorarios);
 
        // Filtra horários no passado se for hoje
        if ($text === '1') {
            $agora = Carbon::now();
            $todosHorarios = array_filter($todosHorarios, function($profs, $h) use ($agora) {
                return Carbon::createFromFormat('H:i', $h) > $agora;
            }, ARRAY_FILTER_USE_BOTH);
        }
 
        if (empty($todosHorarios)) {
            $this->sendMessage($empresa, $session->telefone, "Poxa, não temos mais horários livres para este dia. Vamos tentar outro dia?\n\n*1* - Hoje\n*2* - Amanhã\n*3* - Depois de Amanhã");
            return;
        }
 
        $msg = "Temos os seguintes horários livres para " . $data->format('d/m') . ":\n\n";
        $mapaHorarios = [];
        $contador = 1;
 
        foreach ($todosHorarios as $horario => $profs) {
            $msg .= "*$contador* - $horario\n";
            $mapaHorarios[$contador] = [
                'horario' => $horario,
                'profissionais' => $profs
            ];
            $contador++;
        }
 
        $dados['data_escolhida'] = $data->format('Y-m-d');
        $dados['mapa_horarios'] = $mapaHorarios;
 
        $session->estado_atual = 'aguardando_hora';
        $session->dados_temporarios = $dados;
        $session->save();
 
        $this->sendMessage($empresa, $session->telefone, $msg);
    }
 
    private function handleEstadoAguardandoHora(Empresa $empresa, WhatsappSession $session, string $text)
    {
        $cliente = $this->getClienteByTelefone($empresa, $session->telefone);
        if (!$cliente) {
            $this->sendMessage($empresa, $session->telefone, "Desculpe, ocorreu um erro. Vamos recomeçar!");
            $this->resetSession($session);
            return;
        }
 
        $dados = $session->dados_temporarios;
        $mapa = $dados['mapa_horarios'] ?? [];
 
        if (empty($mapa)) {
            $this->sendMessage($empresa, $session->telefone, "Ops, a sua sessão de horários expirou. Vamos reiniciar o atendimento!");
            $this->resetSession($session);
            $this->handleEstadoInicio($empresa, $session, "");
            return;
        }

        if (!array_key_exists($text, $mapa)) {
            $this->sendMessage($empresa, $session->telefone, "Opção inválida. Digite o número correspondente ao horário.");
            return;
        }
 
        $horarioInfo = $mapa[$text];
        $horarioEscolhido = $horarioInfo['horario'];
        $profDisponiveis = $horarioInfo['profissionais'] ?? [];
 
        $idProfissional = reset($profDisponiveis); 
        $profissional = Usuario::find($idProfissional);
        
        $dataEscolhida = $dados['data_escolhida'];
        $idServico = $dados['id_servico'];
        $servico = Servico::find($idServico);
 
        if (!$profissional || !$servico) {
            $this->sendMessage($empresa, $session->telefone, "Houve um erro interno ao buscar os dados. Tente novamente.");
            $this->resetSession($session);
            return;
        }

        // Agendamento direto (Sempre Pagar no Local)
        DB::table('agenda')->insert([
            'id_empresa' => $empresa->id_empresa,
            'id_cliente' => $cliente->id_cliente,
            'id_usuario' => $profissional->id_usuario,
            'id_servico' => $servico->id_servico,
            'dt_servico' => $dataEscolhida,
            'hr_servico' => $horarioEscolhido,
            'dt_criacao' => now(),
            'status_servico' => 'Agendado',
        ]);
 
        $msg = "Tudo certo, {$cliente->no_cliente}! 🎉\n\nSeu horário para *{$servico->no_servico}* está agendado para o dia *" . Carbon::parse($dataEscolhida)->format('d/m') . "* às *$horarioEscolhido* com a profissional *{$profissional->no_usuario}*.\n\nO pagamento será feito no local. Te esperamos!";
        $this->sendMessage($empresa, $session->telefone, $msg);
        $this->resetSession($session);
    }


 
    private function handleEstadoCancelarAgendamento(Empresa $empresa, WhatsappSession $session, string $text)
    {
        if ($text === '0') {
            $this->sendMessage($empresa, $session->telefone, "Okay, voltando ao menu inicial.\n\n*1* - Agendar Horário\n*2* - Meus Agendamentos");
            $this->resetSession($session);
            return;
        }
 
        $dados = $session->dados_temporarios;
        $mapa = $dados['mapa_agendamentos'] ?? [];
 
        if (!array_key_exists($text, $mapa)) {
            $this->sendMessage($empresa, $session->telefone, "Opção inválida. Digite o *número* correspondente ao agendamento, ou *0* para voltar.");
            return;
        }
 
        $idAgenda = $mapa[$text];
        
        DB::table('agenda')
            ->where('id_agenda', $idAgenda)
            ->update(['status_servico' => 'Cancelada']);
            
        DB::table('contas_a_receber')
            ->where('id_agenda', $idAgenda)
            ->where('status_pagamento', '!=', 'Pago')
            ->update(['status_pagamento' => 'Cancelada']);
 
        DB::table('contas_a_pagar')
            ->where('id_agenda', $idAgenda)
            ->where('status_pagamento', '!=', 'Pago')
            ->update(['status_pagamento' => 'Cancelada']);
 
        $this->sendMessage($empresa, $session->telefone, "Seu agendamento foi cancelado com sucesso!\n\nSe precisar de mais alguma coisa, basta dar um 'Oi'.");
        $this->resetSession($session);
    }
 
    private function resetSession(WhatsappSession $session)
    {
        $session->estado_atual = 'inicio';
        $session->dados_temporarios = [];
        $session->save();
    }
 
    private function sendMessage(Empresa $empresa, string $telefone, string $texto)
    {
        $this->evolutionService->sendMessage($empresa, $telefone, $texto);
    }
}
