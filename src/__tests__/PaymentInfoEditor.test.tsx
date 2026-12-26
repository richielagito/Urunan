import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import "@/lib/i18n";
import { setAppLanguage } from "@/lib/i18n";
import PaymentInfoEditor from "@/components/PaymentInfoEditor";

describe("PaymentInfoEditor", () => {
  beforeEach(() => {
    window.localStorage.clear();
    setAppLanguage("id");
  });

  it("auto-formats selected bank, fat-thumbed account digits, and duplicate a.n. holder", () => {
    const onChange = vi.fn();
    render(
      <PaymentInfoEditor
        initialNote=""
        payerName="Budi"
        onChange={onChange}
      />
    );

    fireEvent.change(screen.getByLabelText(/Bank \/ E-Wallet/i), {
      target: { value: "mandiri" },
    });
    fireEvent.change(screen.getByLabelText(/Nomor Rekening/i), {
      target: { value: "1320 0123abc45678" },
    });
    fireEvent.change(screen.getByLabelText(/Atas Nama/i), {
      target: { value: "a.n. Budi" },
    });

    expect(onChange).toHaveBeenLastCalledWith("Mandiri 1320-0123-4567-8 a.n. Budi");
    expect(screen.getByText("Mandiri 1320-0123-4567-8 a.n. Budi")).toBeInTheDocument();
  });

  it("supports Lainnya (other) custom bank name input and clears cleanly", () => {
    const onChange = vi.fn();
    render(
      <PaymentInfoEditor
        initialNote=""
        payerName="Siti"
        onChange={onChange}
      />
    );

    fireEvent.change(screen.getByLabelText(/Bank \/ E-Wallet/i), {
      target: { value: "other" },
    });
    fireEvent.change(screen.getByLabelText(/Nama Bank \/ Metode Lain/i), {
      target: { value: "Bank Mega" },
    });
    fireEvent.change(screen.getByLabelText(/Nomor Rekening/i), {
      target: { value: "1234567890" },
    });
    fireEvent.change(screen.getByLabelText(/Atas Nama/i), {
      target: { value: "Siti" },
    });

    expect(onChange).toHaveBeenLastCalledWith("Bank Mega 1234-5678-90 a.n. Siti");
    expect(screen.getByText("Bank Mega 1234-5678-90 a.n. Siti")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Hapus/i }));
    expect(onChange).toHaveBeenLastCalledWith("");
  });

  it("hydrates from existing formatted paymentNote preserving leading zeros", () => {
    render(
      <PaymentInfoEditor
        initialNote="GoPay 0812-3456-7890 a.n. Siti"
        payerName="Siti"
        onChange={vi.fn()}
      />
    );

    expect(screen.getByLabelText(/Bank \/ E-Wallet/i)).toHaveValue("gopay");
    expect(screen.getByLabelText(/Nomor Rekening/i)).toHaveValue("0812-3456-7890");
    expect(screen.getByLabelText(/Atas Nama/i)).toHaveValue("Siti");
    expect(screen.getByRole("img", { name: "GoPay" })).toBeInTheDocument();
  });
});
