export type Role = 'customer' | 'admin' | null;

export interface Customer {
  id: string;
  name: string;
  email: string;
  balance: number;
  avatar: string;
}

export interface Transaction {
  id: string;
  customerId: string;
  type: 'earn' | 'redeem';
  purchaseAmount?: number;
  cashbackAmount: number;
  date: string;
  description: string;
}

export interface Promotion {
  id: string;
  title: string;
  description: string;
  validUntil: string;
  image: string;
}
