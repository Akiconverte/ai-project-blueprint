<?php

namespace App\Helpers;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\Auth;

class AuthHelper
{


    public static function getId()
    {
        return Auth::user()['id_usuario'];
    }

    // public static function getEmail()
    // {
    //     Auth::user()['ds_email'];
    // }

    public static function getCompanyId()
    {
        return Auth::user()['id_empresa'];
    }
}
