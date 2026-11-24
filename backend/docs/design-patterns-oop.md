# OOP and Design Patterns

1. Factory — `PaymentProviderFactory` selects a payment provider implementation.
2. Strategy — `DiscountStrategy` with coupon and student discount subclasses.
3. Facade — `CheckoutFacade` coordinates order creation and payment creation.
4. Observer — `EventBus` supports event-driven notification hooks.
5. Proxy — `repositoryProxy` provides a caching proxy around repositories.
6. Inheritance — discount strategy subclasses inherit from `DiscountStrategy`.
7. Composition — services compose repositories and providers.

## MVC/layering
- Routes: HTTP endpoint mapping only.
- Controllers: request/response handling.
- Services: business rules and workflows.
- Repositories: Supabase persistence.
- Models: domain objects.
- Middleware: security, authentication and validation.
- Providers: external services such as Maya and Gemini.
