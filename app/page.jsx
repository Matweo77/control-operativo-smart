import { DashboardShell } from "@/components/dashboard-shell";
import { RemoteScannerView } from "@/components/remote-scanner-view";

export default function Page() {
  const pathname =
    typeof window !== "undefined" ? window.location.pathname.toLowerCase() : "";

  if (pathname === "/escaner" || pathname === "/scaner") {
    return <RemoteScannerView />;
  }

  return <DashboardShell />;
}