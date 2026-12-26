import { describe, it, expect } from "vitest";
import {
  parsePaymentNote,
  applyBankPrefix,
  detectPaymentProvider,
  formatAccountNumber,
  composePaymentNote,
  decomposePaymentNote,
} from "@/lib/paymentInfo";

describe("paymentInfo", () => {
  it("parses BCA with dashed number and account holder", () => {
    const parsed = parsePaymentNote("BCA 1234-5678-90 a.n. Siti");
    expect(parsed).toEqual({
      provider: "bca",
      providerLabel: "BCA",
      customProviderLabel: null,
      accountDisplay: "1234-5678-90",
      accountDigits: "1234567890",
      accountHolder: "Siti",
      copyValue: "1234567890",
      hasAccountNumber: true,
    });
  });

  it("parses Mandiri without account holder", () => {
    const parsed = parsePaymentNote("Mandiri 1320012345678");
    expect(parsed.provider).toBe("mandiri");
    expect(parsed.accountDisplay).toBe("1320012345678");
    expect(parsed.accountDigits).toBe("1320012345678");
    expect(parsed.accountHolder).toBeNull();
    expect(parsed.copyValue).toBe("1320012345678");
    expect(parsed.hasAccountNumber).toBe(true);
  });

  it("parses GoPay phone number format", () => {
    const parsed = parsePaymentNote("GoPay 0812-3456-7890");
    expect(parsed.provider).toBe("gopay");
    expect(parsed.accountDisplay).toBe("0812-3456-7890");
    expect(parsed.copyValue).toBe("081234567890");
    expect(parsed.hasAccountNumber).toBe(true);
  });

  it("prioritizes blu over BCA for blu BCA", () => {
    const parsed = parsePaymentNote("blu BCA 001234567890");
    expect(parsed.provider).toBe("blu");
    expect(parsed.providerLabel).toBe("blu");
    expect(parsed.copyValue).toBe("001234567890");
    expect(parsed.hasAccountNumber).toBe(true);
  });

  it("parses SeaBank with account holder", () => {
    const parsed = parsePaymentNote("SeaBank 901234567890 a.n. Budi");
    expect(parsed.provider).toBe("seabank");
    expect(parsed.accountDisplay).toBe("901234567890");
    expect(parsed.accountHolder).toBe("Budi");
    expect(parsed.copyValue).toBe("901234567890");
    expect(parsed.hasAccountNumber).toBe(true);
  });

  it("falls back cleanly for notes without an account number", () => {
    const parsed = parsePaymentNote("QRIS di kasir");
    expect(parsed.provider).toBe("qris");
    expect(parsed.customProviderLabel).toBeNull();
    expect(parsed.accountDisplay).toBeNull();
    expect(parsed.accountDigits).toBeNull();
    expect(parsed.copyValue).toBe("QRIS di kasir");
    expect(parsed.hasAccountNumber).toBe(false);
  });

  it("handles empty note safely", () => {
    const parsed = parsePaymentNote("   ");
    expect(parsed.provider).toBeNull();
    expect(parsed.customProviderLabel).toBeNull();
    expect(parsed.copyValue).toBe("");
    expect(parsed.hasAccountNumber).toBe(false);
  });

  it("replaces and prepends bank prefixes accurately", () => {
    expect(applyBankPrefix("", "BCA")).toBe("BCA ");
    expect(applyBankPrefix("BCA 1234567890", "Mandiri")).toBe("Mandiri 1234567890");
    expect(applyBankPrefix("blu BCA 001234567890", "GoPay")).toBe("GoPay 001234567890");
    expect(applyBankPrefix("081234567890", "OVO")).toBe("OVO 081234567890");
    expect(detectPaymentProvider("blu BCA 001234567890")?.key).toBe("blu");
  });

  it("formats account numbers preserving leading zeros and stripping non-digits", () => {
    expect(formatAccountNumber("0812 3456 abc 7890", "gopay")).toBe("0812-3456-7890");
    expect(formatAccountNumber("001234567890", "blu")).toBe("0012-3456-7890");
    expect(formatAccountNumber("  Scan di kasir ", "qris")).toBe("Scan di kasir");
  });

  it("composes payment notes cleanly and prevents duplicate a.n. prefixes", () => {
    expect(
      composePaymentNote({
        provider: "bca",
        customBankName: "",
        accountNumber: "",
        accountHolder: "",
      })
    ).toBe("");
    expect(
      composePaymentNote({
        provider: "qris",
        customBankName: "",
        accountNumber: "",
        accountHolder: "",
      })
    ).toBe("QRIS");
    expect(
      composePaymentNote({
        provider: "mandiri",
        customBankName: "",
        accountNumber: "1320 0123abc45678",
        accountHolder: "a.n. Budi",
      })
    ).toBe("Mandiri 1320-0123-4567-8 a.n. Budi");
    expect(
      composePaymentNote({
        provider: "other",
        customBankName: "Bank Mega",
        accountNumber: "1234567890",
        accountHolder: "Siti",
      })
    ).toBe("Bank Mega 1234-5678-90 a.n. Siti");
  });

  it("decomposes canonical and custom notes cleanly and extracts customProviderLabel", () => {
    expect(decomposePaymentNote("BCA 1234-5678-90 a.n. Siti")).toEqual({
      provider: "bca",
      customBankName: "",
      accountNumber: "1234567890",
      accountHolder: "Siti",
    });
    expect(decomposePaymentNote("Bank Mega 1234-5678-90 a.n. Rina")).toEqual({
      provider: "other",
      customBankName: "Bank Mega",
      accountNumber: "1234567890",
      accountHolder: "Rina",
    });
    expect(decomposePaymentNote("QRIS di kasir")).toEqual({
      provider: "qris",
      customBankName: "",
      accountNumber: "di kasir",
      accountHolder: "",
    });
    expect(parsePaymentNote("Bank Mega 1234-5678-90 a.n. Rina")).toMatchObject({
      provider: null,
      providerLabel: null,
      customProviderLabel: "Bank Mega",
      accountDisplay: "1234-5678-90",
      accountDigits: "1234567890",
      accountHolder: "Rina",
      hasAccountNumber: true,
    });
  });
});
