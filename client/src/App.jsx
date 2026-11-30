import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router";
import { MainLayout } from "./layouts/MainLayout";
import { Spinner } from "./components/ui/Spinner";
import NotFoundPage from "./pages/NotFoundPage";

const AssistantPage = lazy(() => import("./features/assistant/AssistantPage"));
const KnowledgeBasePage = lazy(() => import("./features/knowledge-base/KnowledgeBasePage"));
const SettingsPage = lazy(() => import("./features/settings/SettingsPage"));
const AnalyticsPage = lazy(() => import("./features/analytics/AnalyticsPage"));
const ActivityPage = lazy(() => import("./features/activity/ActivityPage"));

function PageFallback() {
  return (
    <div className="flex flex-1 items-center justify-center text-ink-faint">
      <Spinner />
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route index element={<Navigate to="/assistant" replace />} />
        {[
          // One route with an optional segment, so starting a conversation (/assistant → /assistant/:id)
          // doesn't remount the page and cut off the answer that is streaming.
          ["assistant/:conversationId?", AssistantPage],
          ["knowledge-base", KnowledgeBasePage],
          ["settings", SettingsPage],
          ["analytics", AnalyticsPage],
          ["activity", ActivityPage],
        ].map(([path, Page]) => (
          <Route
            key={path}
            path={path}
            element={
              <Suspense fallback={<PageFallback />}>
                <Page />
              </Suspense>
            }
          />
        ))}
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
