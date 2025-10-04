import { useEffect, useState } from "react";
import { contratosService } from "../services/contratosService";
import { departamentosService } from "../services/departamentosService";
import { inquilinosService } from "../services/inquilinosService";

export default function Contratos() {
  const [contratos, setContratos] = useState<any[]>([]);
  const [departamentos, setDepartamentos] = useState<any[]>([]);
  const [inquilinos, setInquilinos] = useState<any[]>([]);
  const [form, setForm] = useState<any>({
    departamento_id: "",
    inquilino_id: "",
    fecha_inicio: "",
    fecha_fin: "",
    monto_mensual: "",
    dia_vencimiento: 5,
    estado: "activo",
  });
  const [editId, setEditId] = useState<bigint | null>(null);

  // 🔹 Cargar datos
  const loadData = async () => {
    const [cts, deps, inqs] = await Promise.all([
      contratosService.getAll(),
      departamentosService.getAll(),
      inquilinosService.getAll()
    ]);
    setContratos(cts);
    setDepartamentos(deps);
    setInquilinos(inqs);
  };

  useEffect(() => {
    loadData();
  }, []);

  // 🔹 Manejar cambios
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // 🔹 Guardar contrato
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const data = {
      ...form,
      departamento_id: BigInt(form.departamento_id),
      inquilino_id: BigInt(form.inquilino_id),
      monto_mensual: parseFloat(form.monto_mensual),
      dia_vencimiento: parseInt(form.dia_vencimiento),
    };

    if (editId) {
      await contratosService.update(editId, data);
      setEditId(null);
    } else {
      await contratosService.create(data);
    }
    setForm({
      departamento_id: "",
      inquilino_id: "",
      fecha_inicio: "",
      fecha_fin: "",
      monto_mensual: "",
      dia_vencimiento: 5,
      estado: "activo",
    });
    loadData();
  };

  // 🔹 Editar
  const handleEdit = (c: any) => {
    setForm({
      departamento_id: c.departamento_id,
      inquilino_id: c.inquilino_id,
      fecha_inicio: c.fecha_inicio.split("T")[0],
      fecha_fin: c.fecha_fin ? c.fecha_fin.split("T")[0] : "",
      monto_mensual: c.monto_mensual,
      dia_vencimiento: c.dia_vencimiento,
      estado: c.estado,
    });
    setEditId(c.id);
  };

  // 🔹 Eliminar
  const handleDelete = async (id: bigint) => {
    if (confirm("¿Seguro que deseas eliminar este contrato?")) {
      await contratosService.remove(id);
      loadData();
    }
  };

  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold mb-4">Contratos</h2>

      {/* Formulario */}
      <form onSubmit={handleSubmit} className="mb-6 grid grid-cols-2 gap-4">
        <select
          name="departamento_id"
          value={form.departamento_id}
          onChange={handleChange}
          className="border p-2 rounded"
          required
        >
          <option value="">Seleccione Departamento</option>
          {departamentos.map((d) => (
            <option key={d.id} value={d.id}>
              {d.nombre}
            </option>
          ))}
        </select>

        <select
          name="inquilino_id"
          value={form.inquilino_id}
          onChange={handleChange}
          className="border p-2 rounded"
          required
        >
          <option value="">Seleccione Inquilino</option>
          {inquilinos.map((i) => (
            <option key={i.id} value={i.id}>
              {i.nombre} {i.apellido}
            </option>
          ))}
        </select>

        <input
          type="date"
          name="fecha_inicio"
          value={form.fecha_inicio}
          onChange={handleChange}
          className="border p-2 rounded"
          required
        />
        <input
          type="date"
          name="fecha_fin"
          value={form.fecha_fin}
          onChange={handleChange}
          className="border p-2 rounded"
        />
        <input
          type="number"
          step="0.01"
          name="monto_mensual"
          placeholder="Monto mensual"
          value={form.monto_mensual}
          onChange={handleChange}
          className="border p-2 rounded"
          required
        />
        <input
          type="number"
          name="dia_vencimiento"
          placeholder="Día de vencimiento"
          value={form.dia_vencimiento}
          onChange={handleChange}
          className="border p-2 rounded"
          required
        />
        <select
          name="estado"
          value={form.estado}
          onChange={handleChange}
          className="border p-2 rounded"
          required
        >
          <option value="activo">Activo</option>
          <option value="finalizado">Finalizado</option>
          <option value="pendiente">Pendiente</option>
        </select>

        <button className="col-span-2 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
          {editId ? "Actualizar" : "Crear"}
        </button>
      </form>

      {/* Tabla de contratos */}
      <table className="w-full border-collapse border text-sm">
        <thead>
          <tr className="bg-gray-100">
            <th className="border px-3 py-2">ID</th>
            <th className="border px-3 py-2">Departamento</th>
            <th className="border px-3 py-2">Inquilino</th>
            <th className="border px-3 py-2">Inicio</th>
            <th className="border px-3 py-2">Fin</th>
            <th className="border px-3 py-2">Monto</th>
            <th className="border px-3 py-2">Vencimiento</th>
            <th className="border px-3 py-2">Estado</th>
            <th className="border px-3 py-2">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {contratos.map((c) => (
            <tr key={c.id}>
              <td className="border px-3 py-2">{c.id}</td>
              <td className="border px-3 py-2">{c.departamentos?.nombre}</td>
              <td className="border px-3 py-2">
                {c.inquilinos?.nombre} {c.inquilinos?.apellido}
              </td>
              <td className="border px-3 py-2">
                {new Date(c.fecha_inicio).toLocaleDateString()}
              </td>
              <td className="border px-3 py-2">
                {c.fecha_fin ? new Date(c.fecha_fin).toLocaleDateString() : "-"}
              </td>
              <td className="border px-3 py-2">{c.monto_mensual}</td>
              <td className="border px-3 py-2">{c.dia_vencimiento}</td>
              <td className="border px-3 py-2">{c.estado}</td>
              <td className="border px-3 py-2 space-x-2">
                <button
                  onClick={() => handleEdit(c)}
                  className="bg-yellow-500 text-white px-2 py-1 rounded hover:bg-yellow-600"
                >
                  Editar
                </button>
                <button
                  onClick={() => handleDelete(c.id)}
                  className="bg-red-500 text-white px-2 py-1 rounded hover:bg-red-600"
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
