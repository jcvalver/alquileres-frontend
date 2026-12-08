import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Footer from "../components/Footer";
import { Spinner } from "../components/ui/spinner";
import { useAuth } from "../contexts/AuthProvider";
import { getErrorMessage } from "../lib/errors";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const { setAuth } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      const { apiFetch } = await import("../lib/api");
      const res = await apiFetch("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });

      if (!res.ok) {
        const payload = await res.json().catch(() => null);
        setError(getErrorMessage(payload, "Error al iniciar sesión"));
        setIsLoading(false);
        return;
      }

      const data = await res.json();
      // Persist token + user via AuthProvider
      setAuth(data.token, data.user ?? null);
      navigate("/");
    } catch (err) {
      setError(getErrorMessage(err, "Error de conexión con el servidor"));
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-gradient-to-b from-gray-50 to-gray-100">
      {/* Contenido principal - crece para llenar espacio disponible */}
      <div className="flex-1 flex items-center justify-center px-4 py-8 pb-32 sm:pb-8">
        <div className="w-full max-w-lg">
          <form
            onSubmit={handleSubmit}
            className="bg-white shadow-xl rounded-xl sm:rounded-t-xl p-8 sm:p-12 w-full"
          >
            <div className="mb-8">
              <h2 className="text-3xl sm:text-4xl font-bold text-center text-gray-900">
                Inicia Sesión
              </h2>
              <p className="text-center text-gray-500 text-sm mt-2">
                Accede a tu cuenta de administración
              </p>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
                {error}
              </div>
            )}

            <div className="mb-6">
              <label className="block text-gray-700 font-medium mb-3">
                Email
              </label>
              <input
                type="email"
                className="w-full border border-gray-300 px-4 py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
                placeholder="admin@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="mb-8">
              <label className="block text-gray-700 font-medium mb-3">
                Contraseña
              </label>
              <input
                type="password"
                className="w-full border border-gray-300 px-4 py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-primary hover:bg-primary-dark text-white font-semibold py-4 rounded-lg transition duration-200 shadow-md hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:opacity-70 disabled:cursor-not-allowed disabled:hover:bg-primary flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <Spinner size="sm" variant="white" />
                  <span>Iniciando sesión...</span>
                </>
              ) : (
                "Entrar"
              )}
            </button>

            {/* Footer dentro del formulario en mobile */}
            <div className="-mx-8 -mb-8 mt-8 px-8 pb-4 pt-3 sm:hidden bg-white rounded-b-xl border-t border-gray-200">
              <Footer variant="login" />
            </div>
          </form>

          {/* Footer como sección separada en desktop */}
          <div className="hidden sm:block bg-white shadow-xl rounded-b-xl px-8 sm:px-12 pt-4 sm:pt-8 pb-4 sm:pb-6 w-full -mt-1 border-t border-gray-200">
            <Footer variant="login" />
          </div>
        </div>
      </div>
    </div>
  );
}
