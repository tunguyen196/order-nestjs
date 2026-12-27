import type { AuthenticatedUser } from '../interfaces/authenticated-user.interface.js';

export class UserEntity implements AuthenticatedUser {
  readonly id: AuthenticatedUser['id'];
  readonly email: AuthenticatedUser['email'];
  readonly fullName: AuthenticatedUser['fullName'];
  readonly role: AuthenticatedUser['role'];

  constructor(user: AuthenticatedUser) {
    this.id = user.id;
    this.email = user.email;
    this.fullName = user.fullName;
    this.role = user.role;
  }
}
