export class PaymentProviderFactory {
  static create(name, providers) {
    const provider = providers[name];
    if (!provider) throw new Error(`Unsupported payment provider: ${name}`);
    return provider;
  }
}
