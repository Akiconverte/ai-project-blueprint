<?php

namespace App\Helpers;

use Illuminate\Database\Eloquent\Builder;

class Pagination
{

    public static function build(Builder $data, array $params = null)
    {
        if (isset($params['sortOrder']) && isset($params['sortField'])) {
            $data->orderBy($params['sortField'], $params['sortOrder']);
        }

        return $data->paginate($params['pageSize'] ?? 8);
    }

}
