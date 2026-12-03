<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateBloquearAgendaRequest extends FormRequest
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
     * Get the validation rules that apply to the request.
     *
     * @return array
     */
    public function rules()
    {
        return [
            'id_usuario' => 'required|exists:users,id',
            'dt_servico' => 'required|date',
            // Regra personalizada para verificar se já existe um bloqueio para o mesmo usuário na mesma data, exceto para o registro atual
            'id_usuario' => [
                Rule::unique('bloquear_agenda')->where(function ($query) {
                    return $query->where('id_usuario', $this->id_usuario)
                        ->whereDate('dt_servico', $this->dt_servico)
                        ->where('id_bloquear_agenda', '!=', $this->id_bloquear_agenda);
                }),
            ],
        ];
    }

    /**
     * Mensagens de errors do request
     *
     * @return array
     */
    public function messages()
    {
        return [
            'id_usuario.unique' => 'Já existe um bloqueio para este usuário nesta data.',
        ];
    }
}
