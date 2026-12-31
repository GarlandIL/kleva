import { useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { DiagnosticScreen } from "./screens/DiagnosticScreen";
import { MockScreen } from "./screens/MockScreen";
import { OnboardingScreen } from "./screens/OnboardingScreen";
import { PracticeScreen } from "./screens/PracticeScreen";
import { ProgressScreen } from "./screens/ProgressScreen";
import { TodayScreen } from "./screens/TodayScreen";
import { useKlevaStore } from "./store/useKlevaStore";

function RootRouter() {
  const { initialized, hasCompletedSetup, initialize } = useKlevaStore();

  useEffect(() => {
    void initialize();
  }, [initialize]);

  if (!initialized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6F5F0] text-sm font-medium text-[#4B5563]">
        Loading your study plan…
      </div>
    );
  }

  return (
    <Routes>
      <Route
        path="/"
        element={<Navigate to={hasCompletedSetup ? "/today" : "/setup"} replace />}
      />
      <Route path="/setup" element={<OnboardingScreen />} />
      <Route path="/today" element={<TodayScreen />} />
      <Route path="/diagnostic" element={<DiagnosticScreen />} />
      <Route path="/practice" element={<PracticeScreen />} />
      <Route path="/mock" element={<MockScreen />} />
      <Route path="/progress" element={<ProgressScreen />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <RootRouter />
    </BrowserRouter>
  );
}

export default App;
