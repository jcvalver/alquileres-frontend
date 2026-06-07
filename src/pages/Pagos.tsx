// This page is currently a thin wrapper around the richer PagosPorContrato UI.
// Keep it minimal to satisfy strict TS settings (noUnusedLocals).
import PagosPorContrato from "../components/PagosPorContrato";

export default function Pagos() {
  return (
     <div className="p-4 sm:p-6 max-w-6xl mx-auto">
      <PagosPorContrato />
    </div>
  );
}