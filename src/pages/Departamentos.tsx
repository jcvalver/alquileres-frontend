// src/pages/Departamentos.tsx
import { useEffect, useState } from "react";
import { departamentosService } from "../services/departamentosService";
import { canWrite, getRole } from "../lib/auth";

interface Departamento {
  id: string;
  nombre: string;
  direccion: string;
  descripcion: string;
  precio_mensual: number;
  tiene_contrato_activo?: boolean;
}

export default function Departamentos() {
  const [departamentos, setDepartamentos] = useState<Departamento[]>([]);
  const [miDepartamento, setMiDepartamento] = useState<Departamento | null>(null);
  const [form, setForm] = useState<Partial<Departamento>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string>("");

  const rol = getRole();
  const writeEnabled = canWrite();

  useEffect(() => {
    if (rol === "inquilino") {
      loadMiDepartamento();
    } else {
      loadDepartamentos();
    }
  }, []);

  const loadDepartamentos = async () => {
    try {
      setError("");
      const data = await departamentosService.getAll();
      setDepartamentos(data);
    } catch (e: any) {
      setError(e?.message || "No se pudieron cargar los departamentos");
    }
  };

  const loadMiDepartamento = async () => {
    try {
      setError("");
      const dep = await departamentosService.getMiActual();
      // Si backend responde {message: ...} en lugar de objeto dep
      if (dep?.message) {
        setMiDepartamento(null);
        setError(dep.message);
        return;
      }
      setMiDepartamento(dep);
    } catch (e: any) {
      setError(e?.message || "No se pudo cargar tu departamento actual");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!writeEnabled) return;
    if (editingId) {
      await departamentosService.update(editingId, form);
    } else {
      await departamentosService.create(form);
    }
    setForm({});
    setEditingId(null);
    loadDepartamentos();
  };

  const handleEdit = (departamento: Departamento) => {
    setForm(departamento);
    setEditingId(departamento.id);
  };

  const handleDelete = async (id: string) => {
    if (!writeEnabled) return;
    await departamentosService.remove(id);
    loadDepartamentos();
  };

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Departamentos</h1>

      {error && (
        <div className="mb-4 rounded border border-red-200 bg-red-50 p-3 text-red-700">
          {error}
        </div>
      )}

      {/* Vista inquilino: solo lectura */}
      {rol === "inquilino" ? (
        <div className="border rounded shadow-sm p-4 bg-white">
          {miDepartamento ? (
            <div className="space-y-2">
              <div>
                <div className="text-sm text-gray-500">Nombre</div>
                <div className="font-semibold">{miDepartamento.nombre}</div>
              </div>
              <div>
                <div className="text-sm text-gray-500">Dirección</div>
                <div>{miDepartamento.direccion}</div>
              </div>
              <div>
                <div className="text-sm text-gray-500">Descripción</div>
                <div>{miDepartamento.descripcion}</div>
              </div>
              <div>
                <div className="text-sm text-gray-500">Precio mensual</div>
                <div>${miDepartamento.precio_mensual}</div>
              </div>
              <div>
                <div className="text-sm text-gray-500">Contrato</div>
                <span className={`inline-block px-2 py-0.5 rounded text-xs font-semibold ${
                  miDepartamento.tiene_contrato_activo
                    ? "bg-green-100 text-green-700"
                    : "bg-red-100 text-red-700"
                }`}>
                  {miDepartamento.tiene_contrato_activo ? "Activo" : "Sin contrato activo"}
                </span>
              </div>
            </div>
          ) : (
            <div className="text-gray-700">No hay departamento actual para mostrar.</div>
          )}
        </div>
      ) : (
        <>

      {/* Formulario */}
      <form
        onSubmit={handleSubmit}
        className="mb-6 p-4 border rounded shadow-md space-y-3"
      >
        <input
          type="text"
          placeholder="Nombre"
          value={form.nombre || ""}
          onChange={(e) => setForm({ ...form, nombre: e.target.value })}
          className="border p-2 w-full rounded"
          required
        />
        <input
          type="text"
          placeholder="Descripción"
          value={form.descripcion || ""}
          onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
          className="border p-2 w-full rounded"
          required
        />
        <input
          type="text"
          placeholder="Dirección"
          value={form.direccion || ""}
          onChange={(e) => setForm({ ...form, direccion: e.target.value })}
          className="border p-2 w-full rounded"
          required
        />
        <input
          type="number"
          placeholder="Precio"
          value={form.precio_mensual || ""}
          onChange={(e) =>
            setForm({ ...form, precio_mensual: Number(e.target.value) })
          }
          className="border p-2 w-full rounded"
          required
        />
        <button
          type="submit"
          className="bg-blue-600 text-white px-4 py-2 rounded"
        >
          {editingId ? "Actualizar" : "Crear"}
        </button>
      </form>

      {/* Lista */}
      <table className="w-full border-collapse border">
        <thead>
          <tr className="bg-gray-100">
            <th className="border px-4 py-2">Nombre</th>
            <th className="border px-4 py-2">Descripción</th>
            <th className="border px-4 py-2">Dirección</th>
            <th className="border px-4 py-2">Precio</th>
            <th className="border px-4 py-2">Contrato</th>
            <th className="border px-4 py-2">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {departamentos.map((dep) => (
            <tr key={dep.id}>
              <td className="border px-4 py-2">{dep.nombre}</td>
              <td className="border px-4 py-2">{dep.descripcion}</td>
              <td className="border px-4 py-2">{dep.direccion}</td>
              <td className="border px-4 py-2">{dep.precio_mensual}</td>
              <td className="border px-4 py-2">
                <span className={`inline-block px-2 py-0.5 rounded text-xs font-semibold ${
                  dep.tiene_contrato_activo
                    ? "bg-green-100 text-green-700"
                    : "bg-red-100 text-red-700"
                }`}>
                  {dep.tiene_contrato_activo ? "Activo" : "Sin contrato"}
                </span>
              </td>
              <td className="border px-4 py-2 space-x-2">
                <button
                  onClick={() => handleEdit(dep)}
                  className="bg-yellow-500 text-white px-2 py-1 rounded"
                >
                  Editar
                </button>
                <button
                  onClick={() => handleDelete(dep.id)}
                  className="bg-red-600 text-white px-2 py-1 rounded"
                >
                  Eliminar
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
        </>
      )}
    </div>
  );
}
