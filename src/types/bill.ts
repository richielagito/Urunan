export interface Participant {
  id: string;
  name: string;
  emoji: string;
  color: string;
}

export interface ReceiptItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

export interface Tether {
  itemId: string;
  participantIds: string[];
}

export interface BillSession {
  id: string;
  billName: string;
  createdAt: string;
  updatedAt: string;
  participants: Participant[];
  items: ReceiptItem[];
  tethers: Tether[];
  tax: number;
  serviceCharge: number;
  discount: number;
  otherFees: number;
  payerId: string | null;
  paymentNote: string;
  settledParticipantIds?: string[];
}

export interface GamifiedBadge {
  key: "sultan" | "hemat" | "beban" | "balance";
  icon: string;
  labelKey: string;
}

export interface ParticipantExtraCharges {
  tax: number;
  serviceCharge: number;
  otherFees: number;
  discount: number;
}

export interface SettlementTransfer {
  from: Participant;
  to: Participant;
  amount: number;
  isSettled: boolean;
}

export interface SplitCalculation {
  itemSubtotal: number;
  assignedSubtotal: number;
  unassignedItemCount: number;
  totalReceiptCost: number;
  isSplitComplete: boolean;
  individualItemSubtotals: Record<string, number>;
  individualTotals: Record<string, number>;
  participantExtras: Record<string, ParticipantExtraCharges>;
  badges: Record<string, GamifiedBadge | null>;
  payer: Participant | null;
  transfers: SettlementTransfer[];
}
