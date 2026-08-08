type FooterProps = {
  fixed?: boolean;
  variant?: "default" | "login";
};

export default function Footer({ variant = "default" }: FooterProps) {
  const year = new Date().getFullYear();

  // Outer wrapper classes: footer is fixed on small screens (mobile)
  // and becomes relative on `sm` and above. Variant controls background.
  const outer = [
    variant === "login" ? "bg-white" : "bg-white",
    variant !== "login" ? "border-t" : "",
    // Fixed at bottom on mobile only if NOT login variant, relative on sm+
    variant === "login" ? "relative" : "fixed bottom-0 left-0 right-0 z-40 sm:relative sm:bottom-auto sm:left-auto sm:right-auto",
    // subtle backdrop for mobile fixed footer
    variant !== "login" ? "backdrop-blur-sm bg-white/90 sm:bg-white/100" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const innerPadding = variant === "login" ? "px-6 py-3" : "px-6 py-4";

  return (
    <footer className={outer}>
      <div className={`max-w-6xl mx-auto ${innerPadding} ${variant === "login" ? "flex flex-col items-center justify-center gap-2" : "flex items-center justify-between gap-3 overflow-x-auto"}`}> 
        <div className={`flex ${variant === "login" ? "flex-col items-center gap-1" : "items-center gap-4"} text-sm text-gray-500`}>
          <a href="#" className="hover:underline">Política de privacidad</a>
          <a href="#" className="hover:underline">Términos</a>
        </div>

        <div className="text-sm text-gray-600 text-center">© {year} VALVIA· Todos los derechos reservados.</div>
      </div>
    </footer>
  );
}
