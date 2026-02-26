import { PaymentStatus } from "./payment-status.enum";

export interface PaymentRequest {
  paymentMethod: string;
  paymentStatus: PaymentStatus;
  amount?: number;
  cardNumber?: string | null;
  cardCVV?: string | null;
  cardExpiry?: string | null;
  cardholderName?: string | null;
}