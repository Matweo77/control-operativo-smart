import { Button } from "@/components/ui/button";
import { RemoteScannerView } from "@/components/remote-scanner-view";

export default function App() {
  const isScannerRoute =
    typeof window !== "undefined" &&
    ["/escaner", "/scaner"].includes(window.location.pathname.toLowerCase());

  if (isScannerRoute) {
    return <RemoteScannerView />;
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-900 text-white">
      <h1 className="text-3xl font-bold">¡Control Operativo Smart Listo! 🚀</h1>
      <Button variant="default" className="bg-blue-600 hover:bg-blue-700">
        Botón de Shadcn
      </Button>
    </div>
  );
}