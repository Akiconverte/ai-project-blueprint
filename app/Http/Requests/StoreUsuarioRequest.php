<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use App\Models\Empresa;
use App\Models\Usuario;
use App\Helpers\AuthHelper;

class StoreUsuarioRequest extends FormRequest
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
        return [];
    }

    /**
     * Mensagens de errors do request
     *
     * @return array
     */
    public function messages()
    {
        return [
            'max_usuarios' => 'Sua empresa já atingiu o limite de usuários permitidos pelo plano contratado.',
        ];
    }

    /**
     * Regras de validação customizadas
     *
     * @return array
     */
    public function withValidator($validator)
    {
        $validator->sometimes('max_usuarios', 'required', function () {
            $empresa = Empresa::findOrFail(AuthHelper::getCompanyId());
            $usuariosCount = Usuario::where('id_empresa', $empresa->id_empresa)->count();

            switch ($empresa->plano) {
                case 'Free':
                    return $usuariosCount >= 2;
                case 'Básico':
                    return $usuariosCount >= 2;
                case 'Essencial':
                    return $usuariosCount >= 3;
                case 'Avançado':
                    return $usuariosCount >= 6;
                case 'Profissional':
                    return $usuariosCount >= 12;
                default:
                    return false;
            }
        });
    }
}
