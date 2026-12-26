import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import LandingPage from "@/pages/LandingPage";
import WorkspacePage from "@/pages/WorkspacePage";
import { isShareHash } from "@/lib/shareCodec";

function RootRoute() {
  const location = useLocation();

  if (isShareHash(location.hash)) {
    return <Navigate to={`/app${location.hash}`} replace />;
  }

  const hasVisited =
    window.localStorage.getItem("krum_has_visited") === "true" ||
    window.localStorage.getItem("urunan_has_visited") === "true";

  if (hasVisited) {
    return <Navigate to="/app" replace />;
  }

  return <LandingPage />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<RootRoute />} />
        <Route path="/app" element={<WorkspacePage />} />
        <Route path="/s/:code" element={<WorkspacePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
