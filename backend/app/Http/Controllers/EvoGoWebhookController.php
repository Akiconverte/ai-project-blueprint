<?php

namespace App\Http\Controllers;

use App\Models\Empresa;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class EvoGoWebhookController extends Controller
{
    public function handle(Request $request)
    {
        $event = $request->input('event');
        $instanceId = $request->input('instanceId');
        $instanceToken = $request->input('instanceToken');

        $empresa = Empresa::where('whatsapp_evogo_id', $instanceId)->first();

        // Fallback for when instanceId is not enough or missing
        if (!$empresa && $instanceToken) {
            $empresa = Empresa::all()->first(function ($item) use ($instanceToken) {
                try {
                    return $item->whatsapp_token && decrypt($item->whatsapp_token) === $instanceToken;
                } catch (\Throwable $e) {
                    return false;
                }
            });
        }

        if (!$empresa) {
            Log::warning('Webhook EvoGo recebido sem empresa correspondente', [
                'event' => $event,
                'instanceId' => $instanceId,
            ]);

            return response()->json(['ok' => true]);
        }

        match ($event) {
            'QRCode', 'QRCODE' => $this->handleQrCode($empresa, $request),
            'Connected', 'PairSuccess', 'CONNECTION' => $this->handleConnected($empresa, $request),
            'Disconnected', 'LoggedOut' => $this->handleDisconnected($empresa, $request),
            'Message', 'MESSAGE' => $this->handleMessage($empresa, $request),
            default => null,
        };

        return response()->json(['ok' => true]);
    }

    private function handleQrCode(Empresa $empresa, Request $request)
    {
        $qrcode = data_get($request->all(), 'data.Qrcode')
            ?? data_get($request->all(), 'data.qrcode')
            ?? data_get($request->all(), 'data.QRCode');

        if ($qrcode) {
            $empresa->update([
                'whatsapp_status' => 'qrcode',
            ]);
        }
    }

    private function handleConnected(Empresa $empresa, Request $request)
    {
        $empresa->update([
            'whatsapp_status' => 'connected',
        ]);
    }

    private function handleDisconnected(Empresa $empresa, Request $request)
    {
        $empresa->update([
            'whatsapp_status' => 'disconnected',
        ]);
    }

    private function handleMessage(Empresa $empresa, Request $request)
    {
        $text = data_get($request->all(), 'data.Message.conversation')
            ?? data_get($request->all(), 'data.Message.extendedTextMessage.text');

        $from = data_get($request->all(), 'data.Info.Sender')
            ?? data_get($request->all(), 'data.Info.Chat');

        // Ignorar se a mensagem foi enviada pelo próprio bot (evita eco/loops)
        $fromMe = data_get($request->all(), 'data.key.fromMe') 
            ?? data_get($request->all(), 'data.Info.FromMe')
            ?? data_get($request->all(), 'data.fromMe');

        if ($fromMe === true || $fromMe === 'true') {
            return;
        }

        // Ignorar mensagens enviadas pela propria maquina (status @broadcast, etc) ou do bot participante
        if (str_contains($from, 'status@broadcast') || str_contains($from, '@bot')) {
            return;
        }

        // Ignorar se o texto for nulo ou vazio
        if (!$text || trim($text) === '') {
            return;
        }

        $messageId = data_get($request->all(), 'data.key.id') 
            ?? data_get($request->all(), 'data.Info.Id') 
            ?? data_get($request->all(), 'data.id');

        if ($messageId) {
            // 1. Filtro via Cache (para performance)
            $cacheKey = "wa_msg_" . $messageId;
            if (cache()->has($cacheKey)) {
                return;
            }
            cache()->put($cacheKey, true, 60);

            // 2. Filtro via Banco de Dados (Deduplicação Concorrente Rígida / Anti-Race Condition)
            try {
                \Illuminate\Support\Facades\DB::table('processed_messages')->insert([
                    'message_id' => $messageId,
                    'created_at' => now()
                ]);
            } catch (\Illuminate\Database\QueryException $e) {
                // Se a chave já existir (erro 23505 no Postgres), ignora a duplicação concorrente
                if ($e->getCode() == '23505') {
                    Log::info('Mensagem concorrente duplicada ignorada no webhook via constraint', ['msg_id' => $messageId]);
                    return;
                }
                throw $e;
            }
        }

        Log::info('Mensagem recebida via EvoGo', [
            'empresa_id' => $empresa->id_empresa,
            'from' => $from,
            'text' => $text,
        ]);

        $botService = app(\App\Services\BotService::class);
        $botService->handleMessage($empresa, $from, $text);
    }
}
