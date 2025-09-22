import { Address } from './address.model';
import { ContactType } from './contact-type.model';

export interface Person {
  id: number | string,
  firstName: string,
  lastName: string,
  middleName?: string,
  sex: string,
  birthday: Date | string,
  address?: Address[],
  contacts?: ContactType[],
}
