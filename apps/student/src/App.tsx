import { Suspense, lazy, useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { KlevaLoader } from "./components/KlevaLoader";
import { useKlevaStore } from "./store/useKlevaStore";

const OnboardingScreen = lazy(() =>
  import("./screens/OnboardingScreen").then((m) => ({ default: m.OnboardingScreen })),
);
const TodayScreen = lazy(() =>
  import("./screens/TodayScreen").then((m) => ({ default: m.TodayScreen })),
);
const DiagnosticScreen = lazy(() =>
  import("./screens/DiagnosticScreen").then((m) => ({ default: m.DiagnosticScreen })),
);
const PracticeScreen = lazy(() =>
  import("./screens/PracticeScreen").then((m) => ({ default: m.PracticeScreen })),
);
const LearningWorkspaceScreen = lazy(() =>
  import("./screens/LearningWorkspaceScreen").then((m) => ({
    default: m.LearningWorkspaceScreen,
  })),
);
const MockScreen = lazy(() =>
  import("./screens/MockScreen").then((m) => ({ default: m.MockScreen })),
);
const ProgressScreen = lazy(() =>
  import("./screens/ProgressScreen").then((m) => ({ default: m.ProgressScreen })),
);
const NotFoundScreen = lazy(() =>
  import("./screens/NotFoundScreen").then((m) => ({ default: m.NotFoundScreen })),
);

function RootRouter() {
  const { initialized, hasCompletedSetup, initialize } = useKlevaStore();

  useEffect(() => {
    void initialize();
  }, [initialize]);

  if (!initialized) {
    return <KlevaLoader fullScreen label="Loading your study plan..." />;
  }

  return (
    <Suspense fallback={<KlevaLoader fullScreen label="Opening view..." />}>
      <Routes>
        <Route
          path="/"
          element={<Navigate to={hasCompletedSetup ? "/today" : "/setup"} replace />}
        />
        <Route path="/setup" element={<OnboardingScreen />} />
        <Route path="/today" element={<TodayScreen />} />
        <Route path="/diagnostic" element={<DiagnosticScreen />} />
        <Route path="/practice" element={<PracticeScreen />} />
        <Route path="/learn/:subtopicId" element={<LearningWorkspaceScreen />} />
        <Route path="/mock" element={<MockScreen />} />
        <Route path="/progress" element={<ProgressScreen />} />
        <Route path="*" element={<NotFoundScreen />} />
      </Routes>
    </Suspense>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <RootRouter />
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;
