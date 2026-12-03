<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\Rule;
use Illuminate\Foundation\Http\FormRequest;

class StoreHorariosFuncionariosRequest extends FormRequest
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
            'dia_semana' => [
                'required',
                function ($attribute, $value, $fail) {
                    $diasSemana = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
                    
                    if (!in_array(strtolower($value), $diasSemana)) {
                        $fail("O campo dia_semana deve ser um dia válido da semana.");
                    }
                    
                    // Verifique se já existe um registro com o mesmo dia da semana para o usuário atual
                    $existingRecord = \App\Models\HorariosFuncionarios::where([
                        'id_usuario' => $this->input('id_usuario'),
                        'dia_semana' => $value,
                    ])->exists();
    
                    if ($existingRecord) {
                        $fail("Já existe um registro para o mesmo dia da semana para este funcionário.");
                    }
                },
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
        return [];
    }
}
