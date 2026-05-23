import { useEffect, useState } from "react";
import { inquilinosService } from "../services/inquilinosService";

export default function Inquilinos() {
  const [inquilinos, setInquilinos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    nombre: "",
    apellido: "",
    dni: "",
    telefono: "",
    correo: "",
    direccion: "",
  });
  const [editId, setEditId] = useState<string | null>(null);

  const fetchInquilinos = async () => {
    setLoading(true);
    const data = await inquilinosService.getAll();
    setInquilinos(Array.isArray(data) ? data : []);
    setLoading(false);
  };

  useEffect(() => {
    fetchInquilinos();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editId) {
      await inquilinosService.update(editId, form);
    } else {
      await inquilinosService.create(form);
    }
    setForm({ nombre: "", apellido: "", dni: "", telefono: "", correo: "", direccion: "" });
    setEditId(null);
    fetchInquilinos();
  };

  const handleEdit = (inquilino: any) => {
    setForm(inquilino);
    setEditId(inquilino.id.toString());
  };

  const handleDelete = async (id: string) => {
    if (confirm("¿Eliminar inquilino?")) {
      await inquilinosService.remove(id);
      fetchInquilinos();
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Inquilinos</h1>

      {/* Formulario */}
      <form onSubmit={handleSubmit} className="bg-white p-4 rounded shadow mb-6 grid grid-cols-2 gap-4">
        <input name="nombre" placeholder="Nombre" value={form.nombre} onChange={handleChange} className="border p-2 rounded" />
        <input name="apellido" placeholder="Apellido" value={form.apellido} onChange={handleChange} className="border p-2 rounded" />
        <input name="dni" placeholder="DNI" value={form.dni} onChange={handleChange} className="border p-2 rounded" />
        <input name="telefono" placeholder="Teléfono" value={form.telefono} onChange={handleChange} className="border p-2 rounded" />
        <input name="correo" placeholder="Correo" value={form.correo} onChange={handleChange} className="border p-2 rounded" />
        <input name="direccion" placeholder="Dirección" value={form.direccion} onChange={handleChange} className="border p-2 rounded col-span-2" />
        <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded col-span-2">
          {editId ? "Actualizar" : "Registrar"}
        </button>
      </form>

      {/* Listado */}
      {loading ? (
        <p>Cargando...</p>
      ) : (
        <table className="w-full bg-white shadow rounded">
          <thead>
            <tr className="bg-gray-200">
              <th className="p-2">ID</th>
              <th className="p-2">Nombre</th>
              <th className="p-2">DNI</th>
              <th className="p-2">Teléfono</th>
              <th className="p-2">Correo</th>
              <th className="p-2">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {inquilinos.map((inq) => (
              <tr key={inq.id} className="border-b">
                <td className="p-2">{inq.id.toString()}</td>
                <td className="p-2">{inq.nombre} {inq.apellido}</td>
                <td className="p-2">{inq.dni}</td>
                <td className="p-2">{inq.telefono}</td>
                <td className="p-2">{inq.correo}</td>
                <td className="p-2 flex gap-2">
                  <button onClick={() => handleEdit(inq)} className="bg-yellow-500 text-white px-3 py-1 rounded">Editar</button>
                  <button onClick={() => handleDelete(inq.id.toString())} className="bg-red-600 text-white px-3 py-1 rounded">Eliminar</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
