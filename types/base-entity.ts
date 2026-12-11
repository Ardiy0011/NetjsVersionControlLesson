export interface BaseEntity {
  id?: string;
  createdBy: string;
  createdDate: string;
  modifiedBy?: string;
  modifiedDate?: string;
  isDeleted?: boolean;
}
