<?php

namespace App\Http\Controllers;

use App\Models\Cliente;
use App\Models\Agenda;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class RetencaoController extends Controller
{
    /**
     * Retorna a lista de clientes "sumidos" (retenção).
     */
    public function sumidos(Request $request)
    {
        $id_empresa = $request->header('id_empresa');
        if (!$id_empresa) {
            return response()->json(['error' => 'Empresa não informada.'], 400);
        }

        $dias_ausente = $request->input('dias', 30);
        $qtd_visitas = $request->input('visitas', 1);
        $id_servico = $request->input('id_servico');
        $id_usuario = $request->input('id_usuario'); // Profissional

        $data_corte = Carbon::now()->subDays($dias_ausente)->format('Y-m-d');

        // Subquery para pegar a última visita (status 4 = Finalizado) e a quantidade total de visitas
        // Vamos agrupar as visitas por cliente.
        $subquery = DB::table('agenda')
            ->select('id_cliente', DB::raw('MAX(dt_servico) as ultima_visita'), DB::raw('COUNT(id_agenda) as total_visitas'))
            ->where('id_empresa', $id_empresa)
            ->where('status_servico', 4) // Considerando 4 = Finalizado/Realizado
            ->groupBy('id_cliente');

        // Cruzar a tabela cliente com a subquery de últimas visitas
        $query = DB::table('cliente as c')
            ->joinSub($subquery, 'a', function ($join) {
                $join->on('c.id_cliente', '=', 'a.id_cliente');
            })
            // Vamos fazer um join para pegar os dados do último agendamento (serviço e profissional)
            ->join('agenda as ultima_agenda', function ($join) use ($id_empresa) {
                $join->on('ultima_agenda.id_cliente', '=', 'c.id_cliente')
                     ->on('ultima_agenda.dt_servico', '=', 'a.ultima_visita')
                     ->where('ultima_agenda.status_servico', 4)
                     ->where('ultima_agenda.id_empresa', $id_empresa);
            })
            // Join com usuario (profissional)
            ->leftJoin('usuario as u', 'ultima_agenda.id_usuario', '=', 'u.id_usuario')
            // Join com servico
            ->leftJoin('servico as s', 'ultima_agenda.id_servico', '=', 's.id_servico')
            ->select(
                'c.id_cliente',
                'c.no_cliente',
                'c.tel_cliente',
                'a.ultima_visita',
                'a.total_visitas',
                's.no_servico as ultimo_servico',
                'u.no_usuario as ultimo_profissional'
            )
            ->where('a.ultima_visita', '<=', $data_corte)
            ->where('a.total_visitas', '>=', $qtd_visitas);

        if ($id_servico) {
            $query->where('ultima_agenda.id_servico', $id_servico);
        }

        if ($id_usuario) {
            $query->where('ultima_agenda.id_usuario', $id_usuario);
        }

        // Subquery para verificar se o cliente tem agendamentos futuros pendentes
        // Se ele tiver agendamento futuro, ele não está "sumido" de verdade.
        $futuros = DB::table('agenda')
            ->select('id_cliente')
            ->where('id_empresa', $id_empresa)
            ->whereIn('status_servico', [1, 2]) // 1=Pendente, 2=Confirmado
            ->where('dt_servico', '>=', Carbon::now()->format('Y-m-d'));

        $query->whereNotIn('c.id_cliente', $futuros);

        // Como pode haver múltiplos agendamentos no mesmo dia (última visita), usamos distinct
        $sumidos = $query->distinct()->orderBy('a.ultima_visita', 'desc')->get();

        return response()->json($sumidos);
    }
}
