type FooterProps = {
  fixed?: boolean;
  variant?: "default" | "login";
};

export default function Footer({ fixed = false, variant = "default" }: FooterProps) {
  const year = new Date().getFullYear();

  // Outer wrapper classes: footer is fixed on small screens (mobile)
  // and becomes relative on `sm` and above. Variant controls background.
  const outer = [
    variant === "login" ? "bg-gray-50" : "bg-white",
    "border-t",
    // Fixed at bottom on mobile, relative on sm+
    "fixed bottom-0 left-0 right-0 z-40 sm:relative sm:bottom-auto sm:left-auto sm:right-auto",
    // subtle backdrop for mobile fixed footer
    "backdrop-blur-sm bg-white/90 sm:bg-white/100",
  ]
    .filter(Boolean)
    .join(" ");

  const innerPadding = variant === "login" ? "px-6 py-6" : "px-6 py-4";

  return (
    <footer className={outer}>
      <div className={`max-w-6xl mx-auto ${innerPadding} flex items-center justify-between gap-3 overflow-x-auto`}> 
        <div className="text-sm text-gray-600 whitespace-nowrap">© {year} VALVIA· Todos los derechos reservados.</div>

        <div className="flex items-center gap-4 text-sm text-gray-500 whitespace-nowrap">
          <a href="#" className="hover:underline">Política de privacidad</a>
          <a href="#" className="hover:underline">Términos</a>
        </div>
      </div>
    </footer>
  );
}
