<?php

namespace App\Http\Controllers;

use App\Services\ScheduledMessageService;

class ScheduledMessageController extends Controller
{
    protected $scheduledMessageService;

    public function __construct(ScheduledMessageService $scheduledMessageService)
    {
        $this->scheduledMessageService = $scheduledMessageService;
    }

    public function sendScheduledMessages()
    {
        $this->scheduledMessageService->sendScheduledMessages();

        return response()->json(['message' => 'Mensagens agendadas enviadas com sucesso']);
    }
}
