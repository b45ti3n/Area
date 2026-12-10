/** The service is not connected, or the provider refused its tokens: the user must connect it. */
export class ConnectionRequiredError extends Error {
  constructor(readonly serviceId: string) {
    super(`The service ${serviceId} is not connected, or needs a new consent`);
    this.name = 'ConnectionRequiredError';
  }
}

/** The provider failed for a reason that isn't the user's (down, overloaded): try again later. */
export class ProviderUnavailableError extends Error {
  constructor(readonly serviceId: string) {
    super(`The provider of the service ${serviceId} failed, try again later`);
    this.name = 'ProviderUnavailableError';
  }
}
