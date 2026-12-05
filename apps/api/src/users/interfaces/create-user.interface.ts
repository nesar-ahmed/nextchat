export interface CreateUserInput {
  email: string;
  username: string;
  displayName: string;
  passwordHash: string;
  avatar?: string;
}
