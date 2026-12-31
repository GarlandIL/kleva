import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { KlevaLogo } from "./KlevaLogo";

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  override state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: "",
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || "Unexpected application error",
    };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Kleva UI boundary caught error:", error, info);
  }

  handleRecover = () => {
    this.setState({ hasError: false, errorMessage: "" });
  };

  override render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6F5F0] px-4 text-[#111827]">
        <div className="w-full max-w-md space-y-5 rounded-2xl border border-[#DDD9CE] bg-white p-6">
          <KlevaLogo />

          <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-[#B45309]"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <h1 className="text-base font-bold text-[#111827]">
                Something interrupted this view
              </h1>
              <p className="text-xs leading-relaxed text-[#4B5563]">
                Your saved answers and target course remain safe on this device.
              </p>
            </div>
          </div>

          {this.state.errorMessage && (
            <p className="rounded-lg bg-[#F6F5F0] px-3 py-2 font-mono text-[11px] text-[#4B5563] break-words">
              {this.state.errorMessage}
            </p>
          )}

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={this.handleRecover}
              className="inline-flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#064E3B] px-4 text-xs font-semibold text-white hover:bg-[#043B2D]"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Try again</span>
            </button>
            <a
              href="/today"
              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-[#DDD9CE] bg-white px-4 text-xs font-semibold text-[#111827] hover:bg-[#ECEAE3]"
            >
              Go to Today
            </a>
          </div>
        </div>
      </div>
    );
  }
}
