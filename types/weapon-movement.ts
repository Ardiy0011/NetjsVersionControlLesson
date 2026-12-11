import { BaseEntity } from './base-entity';

/**
 * Represents a weapon movement record
 * Tracks when weapons are moved from one location to another
 */
export interface WeaponMovement extends BaseEntity {
  id: string;
  weaponId: string;
  fromLocation: string;
  toLocation: string;
  movedBy: string;
  moveDate: string;
  notes: string;
}
