export interface User {
  id: number | string,
  username: string,
  hashedPassword: string,
  firstName: string,
  lastName: string,
  email: string,
  birthday: Date | string,
  phone?: string,
  dateCreated: Date | string,
  lastUpdate: Date | string,
}
