export default function Header() {
  return (
    <header className="bg-white shadow px-6 py-4 flex justify-between items-center">
      <h1 className="text-xl font-bold text-primary">Alquileres App</h1>
      <button className="bg-primary text-white px-4 py-2 rounded hover:bg-primary-dark">
        Login
      </button>
    </header>
  );
}
