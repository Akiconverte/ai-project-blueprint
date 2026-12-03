<?php

namespace App\Console\Commands;

use App\Models\ContasAReceber;
use App\Models\ContasAPagar;
use Carbon\Carbon;
use Illuminate\Console\Command;

class GeraContasRecorrentes extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'contas:gera-recorrentes';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Gera as próximas contas a receber e a pagar recorrentes';

    /**
     * Execute the console command.
     *
     * @return int
     */
    public function handle()
    {
        // Gera contas a receber recorrentes
        $this->geraContasAReceberRecorrentes();

        // Gera contas a pagar recorrentes
        $this->geraContasAPagarRecorrentes();

        $this->info('Contas recorrentes geradas com sucesso!');
        return 0;
    }

    private function geraContasAReceberRecorrentes()
    {
        $contasAReceber = ContasAReceber::where('status_recorrencia_ativa', true)
            ->where(function ($query) {
                $query->whereNull('dt_termino_recorrencia')
                    ->orWhere('dt_termino_recorrencia', '>', date('Y-m-d'));
            })
            ->whereDate('dt_geracao_recorrencia', '=', date('Y-m-d'))
            ->get();

        foreach ($contasAReceber as $conta) {
            $this->geraNovaContaAReceber($conta);
        }
    }

    private function geraContasAPagarRecorrentes()
    {
        $contasAPagar = ContasAPagar::where('status_recorrencia_ativa', true)
            ->where(function ($query) {
                $query->whereNull('dt_termino_recorrencia')
                    ->orWhere('dt_termino_recorrencia', '>', date('Y-m-d'));
            })
            ->whereDate('dt_inicio_recorrencia', '=', date('Y-m-d'))
            ->get();

        foreach ($contasAPagar as $conta) {
            $this->geraNovaContaAPagar($conta);
        }
    }

    private function geraNovaContaAReceber(ContasAReceber $conta)
    {
        $novaConta = $conta->replicate();
        $novaConta->dt_pagamento = $this->atualizarMesEAnoPreservandoDia($conta->dt_pagamento);
        $novaConta->dt_vencimento = $this->atualizarMesEAnoPreservandoDia($conta->dt_vencimento);
        $novaConta->dt_geracao_recorrencia = $this->calcularProximaDataGeracao($conta->frequencia_recorrencia, Carbon::now());
        $novaConta->proxima_dt_vencimento = $this->calcularProximaDataVencimento($conta->frequencia_recorrencia, $conta->proxima_dt_vencimento);
        $novaConta->dt_criacao = Carbon::now();
        $novaConta->save();
    }

    private function geraNovaContaAPagar(ContasAPagar $conta)
    {
        $novaConta = $conta->replicate();
        $novaConta->dt_pagamento = $this->atualizarMesEAnoPreservandoDia($conta->dt_pagamento);
        $novaConta->dt_vencimento = $this->atualizarMesEAnoPreservandoDia($conta->dt_vencimento);
        $novaConta->dt_inicio_recorrencia = $this->calcularProximaDataGeracao($conta->frequencia_recorrencia, Carbon::now());
        $novaConta->proxima_dt_vencimento = $this->calcularProximaDataVencimento($conta->frequencia_recorrencia, $conta->proxima_dt_vencimento);
        $novaConta->dt_criacao = Carbon::now();
        $novaConta->save();
    }

    private function atualizarMesEAnoPreservandoDia($data)
    {
        $dataOriginal = Carbon::parse($data);
        return Carbon::create(now()->year, now()->month, $dataOriginal->day)->format('Y-m-d');
    }
    private function calcularProximaDataVencimento($frequencia, $dataAtual)
    {
        $dataAtual = Carbon::parse($dataAtual);

        switch ($frequencia) {
            case 'mensal':
                return $dataAtual->addMonth()->format('Y-m-d');
            case 'trimestral':
                return $dataAtual->addMonths(3)->format('Y-m-d');
            case 'semestral':
                return $dataAtual->addMonths(6)->format('Y-m-d');
            case 'anual':
                return $dataAtual->addYear()->format('Y-m-d');
            default:
                return null;
        }
    }

    private function calcularProximaDataGeracao($frequencia, $dataAtual)
    {
        $dataAtual = Carbon::parse($dataAtual);

        switch ($frequencia) {
            case 'mensal':
                return $dataAtual->addMonth()->format('Y-m-d');
            case 'trimestral':
                return $dataAtual->addMonths(3)->format('Y-m-d');
            case 'semestral':
                return $dataAtual->addMonths(6)->format('Y-m-d');
            case 'anual':
                return $dataAtual->addYear()->format('Y-m-d');
            default:
                return null;
        }
    }
}
