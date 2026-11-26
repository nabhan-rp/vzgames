import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('VZ Games render boundary caught an error:', error.message, info.componentStack);
  }

  handleReload = (): void => {
    window.location.reload();
  };

  handleGoHome = (): void => {
    window.location.assign('/');
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#FAFAFA] dark:bg-[#0B0D11] text-slate-900 dark:text-slate-100 p-6">
          <div className="max-w-md w-full p-6 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
            <p className="font-mono text-xs text-blue-600 dark:text-blue-400">games.vz.gay</p>
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Terjadi kendala saat menampilkan halaman
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Aplikasi mendeteksi gangguan tak terduga saat memuat data. Muat ulang halaman atau kembali ke beranda untuk melanjutkan.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={this.handleReload}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
              >
                Muat Ulang
              </button>
              <button
                type="button"
                onClick={this.handleGoHome}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-[#2E3648] text-sm font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Kembali ke Beranda
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
