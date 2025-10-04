import { useEffect, useState } from "react";
import { usuariosService } from "../services/usuariosService";

export default function Usuarios() {
  const [usuarios, setUsuarios] = useState<any[]>([]);
  const [form, setForm] = useState<any>({
    nombre: "",
    email: "",
    password: "",
  });
  const [editId, setEditId] = useState<bigint | null>(null);

  // 🔹 Cargar usuarios
  const loadUsuarios = async () => {
    const data = await usuariosService.getAll();
    setUsuarios(data);
  };

  useEffect(() => {
    loadUsuarios();
  }, []);

  // 🔹 Manejar cambios en formulario
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // 🔹 Guardar (crear o actualizar)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editId) {
      await usuariosService.update(editId, form);
      setEditId(null);
    } else {
      await usuariosService.create(form);
    }
    setForm({ nombre: "", email: "", password: "" });
    loadUsuarios();
  };

  // 🔹 Editar usuario
  const handleEdit = (usuario: any) => {
    setForm({
      nombre: usuario.nombre,
      email: usuario.email,
      password: "",
    });
    setEditId(usuario.id);
  };

  // 🔹 Eliminar usuario
  const handleDelete = async (id: bigint) => {
    if (confirm("¿Seguro que deseas eliminar este usuario?")) {
      await usuariosService.remove(id);
      loadUsuarios();
    }
  };

  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold mb-4">Usuarios</h2>

      {/* Formulario */}
      <form onSubmit={handleSubmit} className="mb-6 space-y-3">
        <input
          type="text"
          name="nombre"
          placeholder="Nombre"
          value={form.nombre}
          onChange={handleChange}
          className="border p-2 rounded w-full"
          required
        />
        <input
          type="email"
          name="email"
          placeholder="Correo"
          value={form.email}
          onChange={handleChange}
          className="border p-2 rounded w-full"
          required
        />
        {!editId && (
          <input
            type="password"
            name="password"
            placeholder="Contraseña"
            value={form.password}
            onChange={handleChange}
            className="border p-2 rounded w-full"
            required
          />
        )}
        <button className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
          {editId ? "Actualizar" : "Crear"}
        </button>
      </form>

      {/* Tabla de usuarios */}
      <table className="w-full border-collapse border">
        <thead>
          <tr className="bg-gray-100">
            <th className="border px-4 py-2">ID</th>
            <th className="border px-4 py-2">Nombre</th>
            <th className="border px-4 py-2">Correo</th>
            <th className="border px-4 py-2">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {usuarios.map((u) => (
            <tr key={u.id}>
              <td className="border px-4 py-2">{u.id}</td>
              <td className="border px-4 py-2">{u.nombre}</td>
              <td className="border px-4 py-2">{u.email}</td>
              <td className="border px-4 py-2 space-x-2">
                <button
                  onClick={() => handleEdit(u)}
                  className="bg-yellow-500 text-white px-3 py-1 rounded hover:bg-yellow-600"
                >
                  Editar
                </button>
                <button
                  onClick={() => handleDelete(u.id)}
                  className="bg-red-500 text-white px-3 py-1 rounded hover:bg-red-600"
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
