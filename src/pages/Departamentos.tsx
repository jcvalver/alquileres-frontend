// src/pages/Departamentos.tsx
import { useEffect, useState } from "react";
import { departamentosService } from "../services/departamentosService";

interface Departamento {
  id: string;
  nombre: string;
  direccion: string;
  descripcion: string;
  precio_mensual: number;
}

export default function Departamentos() {
  const [departamentos, setDepartamentos] = useState<Departamento[]>([]);
  const [form, setForm] = useState<Partial<Departamento>>({});
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    loadDepartamentos();
  }, []);

  const loadDepartamentos = async () => {
    const data = await departamentosService.getAll();
    setDepartamentos(data);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
    await departamentosService.remove(id);
    loadDepartamentos();
  };

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Departamentos</h1>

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
    </div>
  );
}
