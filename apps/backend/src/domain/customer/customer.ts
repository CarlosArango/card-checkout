export type Customer = {
  readonly id: string;
  readonly email: string;
  readonly fullName: string;
  readonly phone: string;
};

export type CustomerDetails = Omit<Customer, 'id'>;
