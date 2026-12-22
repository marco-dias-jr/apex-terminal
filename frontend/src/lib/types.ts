export type UserRole = 'ADMIN' | 'AGENT' | 'VIEWER';

export type ReservationStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'CHECKED_IN'
  | 'COMPLETED'
  | 'CANCELLED';

export type SlotType = 'VIP_LOUNGE' | 'GATE' | 'HANGAR' | 'GROUND_SERVICE';

export type PassengerCategory = 'VIP' | 'CREW' | 'SERVICE_PROVIDER';

export interface SessionUser {
  userId: string;
  name: string;
  email: string;
  role: UserRole;
  exp: number;
}

export interface SlotItem {
  id: string;
  code: string;
  name: string;
  type: SlotType;
  capacity: number;
  isActive: boolean;
}

export interface PassengerItem {
  id: string;
  name: string;
  email: string;
  document: string;
  category: PassengerCategory;
}

export interface ReservationItem {
  id: string;
  slotId: string;
  passengerId: string;
  createdById: string;
  scheduledAt: string;
  status: ReservationStatus;
  notes: string | null;
  confirmedAt: string | null;
  checkedInAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  updatedAt: string;
  slot: SlotItem;
  passenger: PassengerItem;
}

export interface PaginatedReservationsResponse {
  data: ReservationItem[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface ApiErrorPayload {
  statusCode?: number;
  code?: string;
  message?: string | string[];
  errors?: Array<{ field: string; message: string }>;
}
