import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import App from "@/App";

vi.mock("@/pages/LandingPage", () => ({
  default: () => <div data-testid="landing-page">Landing Page</div>,
}));

vi.mock("@/pages/WorkspacePage", () => ({
  default: () => <div data-testid="workspace-page">Workspace Page</div>,
}));

describe("App Routing", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, "", "/");
  });

  it("renders LandingPage on '/' for a first-time visitor", () => {
    render(<App />);
    expect(screen.getByTestId("landing-page")).toBeInTheDocument();
    expect(screen.queryByTestId("workspace-page")).not.toBeInTheDocument();
  });

  it("redirects '/' to '/app' when krum_has_visited is set", () => {
    window.localStorage.setItem("krum_has_visited", "true");
    render(<App />);
    expect(screen.getByTestId("workspace-page")).toBeInTheDocument();
    expect(screen.queryByTestId("landing-page")).not.toBeInTheDocument();
  });

  it("redirects '/#share=...' straight to '/app#share=...' workspace", () => {
    window.history.replaceState(null, "", "/#share=abc123");
    render(<App />);
    expect(screen.getByTestId("workspace-page")).toBeInTheDocument();
    expect(window.location.pathname).toBe("/app");
    expect(window.location.hash).toBe("#share=abc123");
  });

  it("redirects '/#S...' compact share hash straight to '/app#S...' workspace", () => {
    window.history.replaceState(null, "", "/#S123ABC");
    render(<App />);
    expect(screen.getByTestId("workspace-page")).toBeInTheDocument();
    expect(window.location.pathname).toBe("/app");
    expect(window.location.hash).toBe("#S123ABC");
  });
});
