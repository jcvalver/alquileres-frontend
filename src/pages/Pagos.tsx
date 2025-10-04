import { useEffect, useState } from "react";
import { pagosService } from "../services/pagosService";
import { contratosService } from "../services/contratosService";
import { estadosPagoService } from "../services/estadosPagoService";

export default function Pagos() {
  const [pagos, setPagos] = useState<any[]>([]);
  const [contratos, setContratos] = useState<any[]>([]);
  const [estadosPago, setEstadosPago] = useState<any[]>([]);
  const [form, setForm] = useState<any>({
    contrato_id: "",
    periodo: "",
    monto_pagado: "",
    monto_esperado:1000,
    estado_id:""
  });
  const [editId, setEditId] = useState<bigint | null>(null);

  const loadData = async () => {
    const [p, c, est] = await Promise.all([
      pagosService.getAll(),
      contratosService.getAll(),
      estadosPagoService.getAll()
    ]);
    setPagos(p);
    setContratos(c);    
    setEstadosPago(est);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const data = {
      ...form,
      contrato_id: BigInt(form.contrato_id),
      monto_pagado: parseFloat(form.monto_pagado),
    };

    if (editId) {
      await pagosService.update(editId, data);
      setEditId(null);
    } else {
      await pagosService.create(data);
    }

    setForm({
      contrato_id: "",
      periodo: "",
      monto_pagado: "",
      monto_esperado:1000,
      estado_id: "",
    });
    loadData();
  };

  const handleEdit = (p: any) => {
    setForm({
      contrato_id: p.contrato_id,
      periodo: p.periodo.split("T")[0],
      monto_pagado: p.monto_pagado,
      estado_id: p.estado_id,
    });
    setEditId(p.id);
  };

  const handleDelete = async (id: bigint) => {
    if (confirm("¿Seguro que deseas eliminar este pago?")) {
      await pagosService.remove(id);
      loadData();
    }
  };

  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold mb-4">Pagos</h2>

      {/* Formulario */}
      <form onSubmit={handleSubmit} className="mb-6 grid grid-cols-2 gap-4">
        <select
          name="contrato_id"
          value={form.contrato_id}
          onChange={handleChange}
          className="border p-2 rounded"
          required
        >
          <option value="">Seleccione Contrato</option>
          {contratos.map((c) => (
            <option key={c.id} value={c.id}>
              {c.departamentos?.nombre} - {c.inquilinos?.nombre} {c.inquilinos?.apellido}
            </option>
          ))}
        </select>

        <input
          type="date"
          name="periodo"
          value={form.periodo}
          onChange={handleChange}
          className="border p-2 rounded"
          required
        />

        <input
          type="number"
          step="0.01"
          name="monto_pagado"
          placeholder="Monto"
          value={form.monto_pagado}
          onChange={handleChange}
          className="border p-2 rounded"
          required
        />

        <select
          name="estado_id"
          value={form.estado_id}
          onChange={handleChange}
          className="border p-2 rounded"
          required
        >
         <option value="">Seleccione Estado</option>
          {estadosPago.map((d) => (
            <option key={d.id} value={d.id}>
              {d.nombre}
            </option>
          ))}

        </select>

        <button className="col-span-2 bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700">
          {editId ? "Actualizar" : "Registrar"}
        </button>
      </form>

      {/* Tabla de pagos */}
      <table className="w-full border-collapse border text-sm">
        <thead>
          <tr className="bg-gray-100">
            <th className="border px-3 py-2">ID</th>
            <th className="border px-3 py-2">Contrato</th>
            <th className="border px-3 py-2">Fecha</th>
            <th className="border px-3 py-2">Monto</th>
            <th className="border px-3 py-2">Estado</th>
            <th className="border px-3 py-2">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {pagos.map((p) => (
            <tr key={p.id}>
              <td className="border px-3 py-2">{p.id}</td>
              <td className="border px-3 py-2">
                {p.contratos?.departamentos?.nombre} -{" "}
                {p.contratos?.inquilinos?.nombre} {p.contratos?.inquilinos?.apellido}
              </td>
              <td className="border px-3 py-2">
                {new Date(p.periodo).toLocaleDateString()}
              </td>
              <td className="border px-3 py-2">{p.monto_pagado}</td>
              <td className="border px-3 py-2">{p.estados_pago?.nombre}</td>
              <td className="border px-3 py-2 space-x-2">
                <button
                  onClick={() => handleEdit(p)}
                  className="bg-yellow-500 text-white px-2 py-1 rounded hover:bg-yellow-600"
                >
                  Editar
                </button>
                <button
                  onClick={() => handleDelete(p.id)}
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
