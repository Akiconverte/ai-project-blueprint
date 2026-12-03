<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreServicoUsuarioRequest extends FormRequest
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
            'id_servico' => [
                'required',
                function ($attribute, $value, $fail) {
                    // Verifique se já existe um registro com o mesmo serviço para o mesmo usuário atual
                    $existingRecord = \App\Models\ServicoUsuario::where([
                        'id_usuario' => $this->input('id_usuario'),
                        'id_servico' => $value,
                    ])->exists();

                    if ($existingRecord) {
                        $fail("Já existe um registro para o mesmo serviço para este funcionário.");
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
