import { DashboardShell } from '@/components/dashboard-shell';
import { RemoteScannerView } from '@/components/remote-scanner-view';

export default function Page() {
  const isScannerRoute =
    typeof window !== 'undefined' &&
    ['/escaner', '/scaner'].includes(window.location.pathname.toLowerCase());

  if (isScannerRoute) {
    return <RemoteScannerView />;
  }

  return <DashboardShell />;
}