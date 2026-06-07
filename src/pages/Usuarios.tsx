import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { usuariosService } from "../services/usuariosService";
import { getRole } from "../lib/auth";
import { inquilinosService } from "../services/inquilinosService";

export default function Usuarios() {
  const rol = getRole();

  const [usuarios, setUsuarios] = useState<any[]>([]);
  const [inquilinosDisponibles, setInquilinosDisponibles] = useState<any[]>([]);
  const [form, setForm] = useState<any>({
    nombre: "",
    email: "",
    password: "",
    rol: "propietario",
    inquilino_id: "",
  });
  const [editId, setEditId] = useState<bigint | null>(null);

  if (rol !== "admin") return <Navigate to="/" replace />;

  // 🔹 Cargar usuarios
  const loadUsuarios = async () => {
    const data = await usuariosService.getAll();
    setUsuarios(data);
  };

  useEffect(() => {
    // Solo admin debería ver/usar este módulo (backend también lo bloquea)
    if (rol === "admin") {
      loadUsuarios();
      // para linkear usuarios inquilino
      inquilinosService
        .getDisponiblesParaUsuario()
        .then(setInquilinosDisponibles)
        .catch(() => setInquilinosDisponibles([]));
    }
  }, []);

  // 🔹 Manejar cambios en formulario
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // 🔹 Guardar (crear o actualizar)
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rol !== "admin") return;

    const payload = {
      ...form,
      // evitar mandar inquilino_id si no aplica
      inquilino_id: form.rol === "inquilino" ? form.inquilino_id || undefined : undefined,
      // si edit y password vacío, no enviar
      password: editId && !form.password ? undefined : form.password,
    };

    if (editId) {
      await usuariosService.update(editId, payload);
      setEditId(null);
    } else {
      await usuariosService.create(payload);
    }
    setForm({ nombre: "", email: "", password: "", rol: "propietario", inquilino_id: "" });
    loadUsuarios();

    // recargar disponibles (por si se linkeó uno)
    try {
      const disp = await inquilinosService.getDisponiblesParaUsuario();
      setInquilinosDisponibles(disp);
    } catch {
      setInquilinosDisponibles([]);
    }
  };

  // 🔹 Editar usuario
  const handleEdit = (usuario: any) => {
    setForm({
      nombre: usuario.nombre,
      email: usuario.email,
      password: "",
      rol: usuario.rol ?? "propietario",
      inquilino_id: "",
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
    <div className="p-4 sm:p-6 max-w-6xl mx-auto">
      <h2 className="text-2xl font-bold mb-4">Usuarios</h2>

      {rol !== "admin" && (
        <div className="rounded border border-yellow-200 bg-yellow-50 p-3 text-yellow-900">
          Sin permisos para administrar usuarios.
        </div>
      )}

      {rol === "admin" && (
        <>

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

        <select
          name="rol"
          value={form.rol}
          onChange={handleSelectChange}
          className="border p-2 rounded w-full"
          required
        >
          <option value="admin">Admin</option>
          <option value="propietario">Propietario</option>
          <option value="inquilino">Inquilino</option>
        </select>

        {form.rol === "inquilino" && !editId && (
          <select
            name="inquilino_id"
            value={form.inquilino_id}
            onChange={handleSelectChange}
            className="border p-2 rounded w-full"
            required
          >
            <option value="">Vincular a inquilino...</option>
            {inquilinosDisponibles.map((i) => (
              <option key={i.id} value={i.id}>
                {i.nombre} {i.apellido} (DNI {i.dni || "-"})
              </option>
            ))}
          </select>
        )}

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

        {editId && (
          <input
            type="password"
            name="password"
            placeholder="Nueva contraseña (opcional)"
            value={form.password}
            onChange={handleChange}
            className="border p-2 rounded w-full"
          />
        )}
        <button className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
          {editId ? "Actualizar" : "Crear"}
        </button>
      </form>

      {/* Tabla de usuarios */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse border min-w-[720px]">
        <thead>
          <tr className="bg-gray-100">
            <th className="border px-4 py-2">ID</th>
            <th className="border px-4 py-2">Nombre</th>
            <th className="border px-4 py-2">Correo</th>
            <th className="border px-4 py-2">Rol</th>
            <th className="border px-4 py-2">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {usuarios.map((u) => (
            <tr key={u.id}>
              <td className="border px-4 py-2">{u.id}</td>
              <td className="border px-4 py-2">{u.nombre}</td>
              <td className="border px-4 py-2">{u.email}</td>
              <td className="border px-4 py-2">{u.rol}</td>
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
        </>
      )}
    </div>
  );
}
