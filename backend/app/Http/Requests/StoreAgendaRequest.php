<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;
use Illuminate\Support\Facades\DB;

class StoreAgendaRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     *
     * @return bool
     */
    public function authorize()
    {
        return true;
    }

    /**
     * Prepare the data for validation.
     *
     * @return void
     */
    protected function prepareForValidation()
    {
        // Verificar se o campo dt_pagamento está nulo ou se é maior que a data atual e maior que dt_servico
        if ($this->filled('dt_pagamento')) {
            if ($this->input('dt_pagamento') > now() && $this->input('dt_pagamento') > $this->input('dt_servico')) {
                $this->merge([
                    'status_servico' => 'Pendente'
                ]);
            }
        } else {
            // Se dt_pagamento for nulo, definir status_servico como Agendado
            $this->merge([
                'status_servico' => 'Agendado'
            ]);
        }
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array
     */
    public function rules()
    {
        return [
            'id_usuario' => 'required|integer',
            'dt_servico' => 'required|string',
            'hr_servico' => 'required|string', // Certifique-se de que o formato é compatível com seu banco de dados
        ];
    }

    /**
     * Custom validation logic.
     *
     * @return void
     */
    protected function withValidator(Validator $validator)
    {
        $validator->after(function ($validator) {
            // Verificar se já existe um agendamento para o mesmo usuário e empresa na mesma data e hora
            $exists = DB::table('agenda')
                ->where('id_usuario', $this->input('id_usuario'))
                ->where('dt_servico', $this->input('dt_servico'))
                ->where('hr_servico', $this->input('hr_servico'))
                ->exists();

            if ($exists) {
                $validator->errors()->add('hr_servico', 'Esse horário já está ocupado. Por favor, escolha um novo horário para o seu agendamento.');
            }
        });
    }

    /**
     * Mensagens de errors do request
     *
     * @return array
     */
    public function messages()
    {
        return [
            // Mensagem de erro personalizada já foi adicionada na validação personalizada
        ];
    }
}
