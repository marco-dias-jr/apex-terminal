import { Slot } from '../../../domain/reservation/enterprise/entities/slot';

export interface SlotHttpResponse {
  id: string;
  code: string;
  name: string;
  type: string;
  capacity: number;
  isActive: boolean;
}

export class SlotPresenter {
  static toHTTP(slot: Slot): SlotHttpResponse {
    return {
      id: slot.id.toString(),
      code: slot.code,
      name: slot.name,
      type: slot.type,
      capacity: slot.capacity,
      isActive: slot.isActive,
    };
  }
}
