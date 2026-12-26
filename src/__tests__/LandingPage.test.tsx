import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import "@/lib/i18n";
import { setAppLanguage } from "@/lib/i18n";
import LandingPage from "@/pages/LandingPage";

function renderLanding() {
  return render(
    <MemoryRouter>
      <LandingPage />
    </MemoryRouter>
  );
}

describe("LandingPage redesign", () => {
  beforeEach(() => {
    window.localStorage.clear();
    setAppLanguage("id");
  });

  it("uses semantic landmarks, single h1, skip link, and removes the old headline biscuit pill", () => {
    renderLanding();

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("banner")).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Landing" })).toBeInTheDocument();
    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Lewati ke konten utama/i })
    ).toHaveAttribute("href", "#landing-main");

    expect(
      screen.queryByText("Gratis • Tanpa Akun • Privat")
    ).not.toBeInTheDocument();

    const appLinks = screen
      .getAllByRole("link")
      .filter((link) => link.getAttribute("href") === "/app");
    expect(appLinks.length).toBeGreaterThanOrEqual(3);
  });

  it("updates live totals when toggling a friend chip in the interactive hero demo and resets cleanly", () => {
    renderLanding();

    const stage = screen
      .getByRole("group", { name: "Sample hangout bills" })
      .closest(".krum-landing-stage") as HTMLElement;
    expect(stage).not.toBeNull();

    const initialSitiTotal = within(stage).getByText("Rp70.341");
    expect(initialSitiTotal).toBeInTheDocument();

    const bakmiHeading = within(stage).getByText("Bakmi Ayam");
    const bakmiCard = bakmiHeading.closest(".krum-item-card") as HTMLElement;
    expect(bakmiCard).not.toBeNull();

    const sitiChip = within(bakmiCard).getByRole("button", { name: /Siti/i });
    expect(sitiChip).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(sitiChip);

    expect(sitiChip).toHaveAttribute("aria-pressed", "false");
    expect(within(stage).queryByText("Rp70.341")).not.toBeInTheDocument();

    const resetBtn = within(stage).getByRole("button", { name: /Reset/i });
    fireEvent.click(resetBtn);
    expect(within(stage).getByText("Rp70.341")).toBeInTheDocument();
  });

  it("switches demo scenarios and swaps official bank SVG logos", () => {
    renderLanding();

    expect(screen.getByText("Sate Senayan")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Hotpot Geng" }));
    expect(screen.getByText("Haidilao Gandaria")).toBeInTheDocument();
    expect(screen.getAllByRole("img", { name: "Mandiri" }).length).toBeGreaterThanOrEqual(1);

    fireEvent.click(screen.getByRole("button", { name: "Ngopi Sore" }));
    expect(screen.getByText("Kopi Tuku Kemang")).toBeInTheDocument();
    expect(screen.getAllByRole("img", { name: "GoPay" }).length).toBeGreaterThanOrEqual(1);
  });

  it("renders official bank logos in the ribbon and supports live EN/ID translation", () => {
    renderLanding();

    for (const label of ["BCA", "Mandiri", "BNI", "BRI", "GoPay", "OVO", "DANA", "QRIS"]) {
      expect(screen.getAllByRole("img", { name: label }).length).toBeGreaterThanOrEqual(1);
    }

    fireEvent.click(screen.getByRole("button", { name: "EN" }));
    expect(document.documentElement.lang).toBe("en");
    expect(
      screen.getByRole("heading", { level: 1, name: /Split the hangout tab/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "ID" }));
    expect(document.documentElement.lang).toBe("id");
    expect(
      screen.getByRole("heading", { level: 1, name: /Patungan bareng temen/i })
    ).toBeInTheDocument();
  });
});
