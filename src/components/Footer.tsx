type FooterProps = {
  fixed?: boolean;
  variant?: "default" | "login";
};

export default function Footer({ fixed = false, variant = "default" }: FooterProps) {
  const year = new Date().getFullYear();

  // Outer wrapper classes: variant controls background and spacing;
  // when `fixed` we pin the footer to the bottom on large screens only.
  const outer = [
    variant === "login" ? "bg-gray-50" : "bg-white",
    "border-t",
    fixed ? "lg:fixed lg:bottom-0 lg:left-0 lg:right-0 lg:z-40" : "mt-6",
    fixed ? "backdrop-blur-sm bg-white/90" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const innerPadding = variant === "login" ? "px-6 py-6" : "px-6 py-4";

  return (
    <footer className={outer}>
      <div className={`max-w-6xl mx-auto ${innerPadding} flex items-center justify-between gap-3 overflow-x-auto`}> 
        <div className="text-sm text-gray-600 whitespace-nowrap">© {year} VALVIA · Todos los derechos reservados.</div>

        <div className="flex items-center gap-4 text-sm text-gray-500 whitespace-nowrap">
          <a href="#" className="hover:underline">Política de privacidad</a>
          <a href="#" className="hover:underline">Términos</a>
        </div>
      </div>
    </footer>
  );
}
