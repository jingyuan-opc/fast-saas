# Payment Support Module

This module provides a unified interface for integrating multiple payment providers (Creem, Stripe) into the application.

## Architecture

The payment module follows the **Strategy Pattern** to allow seamless switching between different payment providers without changing business logic.

### Directory Structure

```
server/support/payment/
├── types.ts              # Common interfaces and types
├── factory.ts            # Provider factory and instance management
├── index.ts              # Main exports
└── providers/
    ├── creem.ts          # Creem provider implementation
    └── stripe.ts         # Stripe provider implementation
```

## Core Concepts

### PaymentProvider Interface

All payment providers implement the `PaymentProvider` interface:

```typescript
interface PaymentProvider {
  readonly name: string;
  createCheckoutSession(
    request: CheckoutSessionRequest
  ): Promise<CheckoutSessionResponse>;
  cancelSubscription(
    subscriptionId: string,
    cancelAtPeriodEnd?: boolean
  ): Promise<SubscriptionCancelResponse>;
  upgradeSubscription(
    subscriptionId: string,
    newProductId: string,
    prorationMode?: string
  ): Promise<SubscriptionUpgradeResponse>;
  reactivateSubscription(subscriptionId: string): Promise<void>;
  verifyWebhookSignature(payload: Buffer | string, signature: string): boolean;
  parseWebhookEvent(payload: Buffer | string): WebhookEvent;
}
```

### Normalized Webhook Events

All providers normalize their webhook events to a common format:

```typescript
interface WebhookEvent {
  id: string;
  type: string; // Normalized event type (e.g., 'checkout.completed')
  provider: string; // Provider name ('creem' or 'stripe')
  data: Record<string, unknown>; // Original event data
  createdAt: Date;
}
```

## Usage

### Getting a Payment Provider

```typescript
import { getPaymentProvider } from "@@/server/support/payment";

// Get the default provider (from PAYMENT_PROVIDER env var)
const provider = getPaymentProvider();

// Or get a specific provider
import { PaymentFactory } from "@@/server/support/payment";
const creemProvider = PaymentFactory.getProvider("creem");
const stripeProvider = PaymentFactory.getProvider("stripe");
```

### Creating a Checkout Session

```typescript
const session = await provider.createCheckoutSession({
  productId: "prod_123",
  metadata: {
    userId: "456",
    planId: "789",
  },
});

console.log(session.checkoutUrl); // Redirect user here
```

### Handling Webhooks

Webhook handlers are located in `server/api/webhooks/`:

- `creem.post.ts` - Handles Creem webhooks
- `stripe.post.ts` - Handles Stripe webhooks

Both handlers:

1. Verify webhook signature
2. Parse and normalize the event
3. Pass to `PaymentService.processWebhookEvent()` for processing

## Configuration

### Environment Variables

#### Creem

```env
PAYMENT_PROVIDER=creem
CREEM_API_KEY=your_api_key
CREEM_WEBHOOK_SECRET=your_webhook_secret
CREEM_BASE_URL=https://api.creem.io  # Optional
```

#### Stripe

```env
PAYMENT_PROVIDER=stripe
STRIPE_API_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
APP_URL=https://yourdomain.com  # For success/cancel URLs
```

## Supported Providers

### Creem

- **SDK**: `creem` (v0.4.0)
- **Implementation**: `server/support/payment/providers/creem.ts`
- **Note**: The Creem SDK requires `xApiKey` to be passed in each method call, not in the constructor
- **Webhook Events**:
  - `checkout.completed`
  - `subscription.paid`
  - `subscription.canceled`

### Stripe

- **SDK**: `stripe` (v20.0.0)
- **Implementation**: `server/support/payment/providers/stripe.ts`
- **Webhook Events** (normalized):
  - `checkout.session.completed` → `checkout.completed`
  - `invoice.paid` → `subscription.paid`
  - `customer.subscription.deleted` → `subscription.canceled`

## Adding a New Provider

To add a new payment provider:

1. Create a new file in `server/support/payment/providers/`
2. Implement the `PaymentProvider` interface
3. Add the provider to `PaymentFactory` in `factory.ts`
4. Create a webhook handler in `server/api/webhooks/`
5. Update environment configuration

Example:

```typescript
// server/support/payment/providers/newprovider.ts
export class NewProvider implements PaymentProvider {
  readonly name = "newprovider";

  // Implement all required methods...

  static createFromEnv(): NewProvider {
    const apiKey = process.env.NEWPROVIDER_API_KEY || "";
    return new NewProvider(apiKey);
  }
}
```

## Migration from Old Creem Implementation

The old Creem implementation (`server/support/creem/`) has been replaced with the new unified interface. Key changes:

1. **Import changes**:

   ```typescript
   // Old
   import { CreemClient } from "@@/server/support/creem/client";

   // New
   import { getPaymentProvider } from "@@/server/support/payment";
   ```

2. **API changes**:

   ```typescript
   // Old
   const session = await creemClient.createCheckoutSession(...)

   // New
   const session = await provider.createCheckoutSession(...)
   ```

3. **Response format**:
   - Old: `checkout_url`
   - New: `checkoutUrl` (camelCase)

## Testing

To test different providers:

1. Set `PAYMENT_PROVIDER` environment variable
2. Configure provider-specific credentials
3. Run the application and test checkout flow
4. Test webhook handling using provider's test mode

## Error Handling

Each provider has its own error class:

- `CreemError` - Creem-specific errors
- `StripeError` - Stripe-specific errors

Both extend the standard `Error` class and include:

- `statusCode` - HTTP status code (if applicable)
- `responseData` - Raw error response from provider

## Best Practices

1. **Always use the factory**: Don't instantiate providers directly
2. **Handle errors gracefully**: Catch provider-specific errors
3. **Log appropriately**: Use the logger with provider context
4. **Test webhooks**: Use provider test modes before going live
5. **Verify signatures**: Always verify webhook signatures in production

## Future Enhancements

- [ ] Add support for one-time payments
- [ ] Add support for payment methods management
- [ ] Add support for invoices and receipts
- [ ] Add support for refunds
- [ ] Add comprehensive unit tests
- [ ] Add integration tests with provider test modes
