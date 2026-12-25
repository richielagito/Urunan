export type AutoBadgeKey =
  | "sultan"
  | "hemat"
  | "beban"
  | "donatur"
  | "kafein"
  | "maruk"
  | "sosialita"
  | "solo"
  | "nyemil"
  | "balance";

export type CustomBadgeKey =
  | "ultah"
  | "sopir"
  | "fotografer"
  | "gajian"
  | "tanggaltua"
  | "pedas"
  | "boba"
  | "mainchar";

export type BadgeKey = AutoBadgeKey | CustomBadgeKey;

export interface Participant {
  id: string;
  name: string;
  emoji: string;
  color: string;
  customBadgeKey?: CustomBadgeKey;
}

export interface FriendPresetMember {
  name: string;
  emoji: string;
  color: string;
  customBadgeKey?: CustomBadgeKey;
}

export interface FriendGroupPreset {
  id: string;
  name: string;
  members: FriendPresetMember[];
  defaultPayerIndex?: number;
  defaultPaymentNote?: string;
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
  key: BadgeKey;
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
