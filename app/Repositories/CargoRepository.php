<?php

namespace App\Repositories;

use App\Interfaces\CargoServiceInterface;
use App\Models\Cargo;
use Illuminate\Support\Facades\Auth;

/**
 * Class cargoRepository.
 */
class CargoRepository extends BaseRepository implements CargoServiceInterface
{
    protected $cargo;

    public function __construct(Cargo $cargo)
    {
        parent::__construct($cargo);
        $this->cargo = $cargo;
    }

    public function search(array $attributes)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->cargo->query()
            ->select('cargo.*')
            ->from('cargo')
            ->where('id_empresa', $companyId)
            ->orderBy('id_cargo', 'desc');

        if (isset($attributes['filtroNoCargo'])) {
            $filtroNoCargo = $attributes['filtroNoCargo'];
            $query = $this->filterNoCargo($query, $filtroNoCargo);
        }

        return $query;
    }

    private function filterNoCargo($query, string $cargo)
    {
        return $query->where('no_cargo', 'ilike', '%' . $cargo . '%');
    }

    public function getAll()
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->cargo->query()
            ->select('cargo.*')
            ->from('cargo')
            ->where('id_empresa', $companyId)
            ->orderBy('id_cargo', 'desc')
            ->get();
        return $query;
    }

    public function getById($id)
    {
        $companyId = Auth::user()->id_empresa;
        $query = $this->cargo->query()
            ->select('cargo.*')
            ->from('cargo')
            ->where('id_empresa', $companyId)
            ->where('id_cargo', $id)
            ->first();
        return $query->get();
    }
}
