# Payment Module Architecture

## System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        Application Layer                         │
│  ┌──────────────────────┐      ┌──────────────────────┐        │
│  │ SubscriptionService  │      │   PaymentService     │        │
│  └──────────┬───────────┘      └──────────┬───────────┘        │
│             │                              │                     │
│             └──────────────┬───────────────┘                     │
│                            │                                     │
└────────────────────────────┼─────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Payment Support Layer                         │
│                                                                   │
│  ┌────────────────────────────────────────────────────────┐    │
│  │              PaymentFactory                             │    │
│  │  ┌──────────────────────────────────────────────────┐  │    │
│  │  │  getProvider(type?: 'creem' | 'stripe')          │  │    │
│  │  └──────────────────────────────────────────────────┘  │    │
│  └───────────────────┬────────────────────────────────────┘    │
│                      │                                           │
│         ┌────────────┴────────────┐                             │
│         ▼                         ▼                             │
│  ┌──────────────┐         ┌──────────────┐                     │
│  │ CreemProvider│         │StripeProvider│                     │
│  │              │         │              │                     │
│  │ implements   │         │ implements   │                     │
│  │ PaymentProvider        │ PaymentProvider                    │
│  └──────┬───────┘         └──────┬───────┘                     │
│         │                        │                              │
└─────────┼────────────────────────┼──────────────────────────────┘
          │                        │
          ▼                        ▼
┌──────────────────┐      ┌──────────────────┐
│   Creem SDK      │      │   Stripe SDK     │
│   (creem)        │      │   (stripe)       │
└──────────────────┘      └──────────────────┘
          │                        │
          ▼                        ▼
┌──────────────────┐      ┌──────────────────┐
│  Creem API       │      │  Stripe API      │
└──────────────────┘      └──────────────────┘
```

## Webhook Flow

```
┌─────────────┐
│   Creem     │
│   Webhook   │
└──────┬──────┘
       │
       ▼
┌─────────────────────────────┐
│ /api/webhooks/creem.post.ts │
└──────────┬──────────────────┘
           │
           │ 1. Verify signature
           │ 2. Parse event
           │ 3. Normalize event
           │
           ▼
    ┌──────────────┐
    │ CreemProvider│
    └──────┬───────┘
           │
           │ WebhookEvent {
           │   id, type, provider,
           │   data, createdAt
           │ }
           │
           ▼
    ┌──────────────────┐
    │ PaymentService   │
    │ .processWebhook  │
    └──────┬───────────┘
           │
           │ 1. Check idempotency
           │ 2. Process event
           │ 3. Update database
           │
           ▼
    ┌──────────────────┐
    │   Database       │
    └──────────────────┘

┌─────────────┐
│   Stripe    │
│   Webhook   │
└──────┬──────┘
       │
       ▼
┌──────────────────────────────┐
│ /api/webhooks/stripe.post.ts │
└──────────┬───────────────────┘
           │
           │ 1. Verify signature
           │ 2. Parse event
           │ 3. Normalize event
           │
           ▼
    ┌──────────────┐
    │StripeProvider│
    └──────┬───────┘
           │
           │ WebhookEvent {
           │   id, type, provider,
           │   data, createdAt
           │ }
           │
           ▼
    ┌──────────────────┐
    │ PaymentService   │
    │ .processWebhook  │
    └──────┬───────────┘
           │
           │ 1. Check idempotency
           │ 2. Process event
           │ 3. Update database
           │
           ▼
    ┌──────────────────┐
    │   Database       │
    └──────────────────┘
```

## PaymentProvider Interface

```typescript
interface PaymentProvider {
  // Identity
  readonly name: string

  // Checkout
  createCheckoutSession(request: CheckoutSessionRequest)
    → Promise<CheckoutSessionResponse>

  // Subscription Management
  cancelSubscription(subscriptionId, cancelAtPeriodEnd?)
    → Promise<SubscriptionCancelResponse>

  upgradeSubscription(subscriptionId, newProductId, prorationMode?)
    → Promise<SubscriptionUpgradeResponse>

  reactivateSubscription(subscriptionId)
    → Promise<void>

  // Webhook Handling
  verifyWebhookSignature(payload, signature)
    → boolean

  parseWebhookEvent(payload)
    → WebhookEvent
}
```

## Event Type Normalization

```
Creem Events              →  Normalized Events
─────────────────────────────────────────────
checkout.completed        →  checkout.completed
subscription.paid         →  subscription.paid
subscription.canceled     →  subscription.canceled

Stripe Events             →  Normalized Events
─────────────────────────────────────────────
checkout.session.completed → checkout.completed
invoice.paid              →  subscription.paid
customer.subscription.deleted → subscription.canceled
```

## Usage Example

```typescript
// 1. Get provider (auto-selected from env)
import { getPaymentProvider } from "@@/server/support/payment";
const provider = getPaymentProvider();

// 2. Create checkout session
const session = await provider.createCheckoutSession({
  productId: "prod_123",
  metadata: { userId: "456" },
});

// 3. Redirect user
return { checkoutUrl: session.checkoutUrl };

// 4. Handle webhook (automatic)
// POST /api/webhooks/creem
// POST /api/webhooks/stripe
```

## Configuration Flow

```
Environment Variables
        │
        ├─ PAYMENT_PROVIDER=creem
        │  CREEM_API_KEY=...
        │  CREEM_WEBHOOK_SECRET=...
        │
        └─ PAYMENT_PROVIDER=stripe
           STRIPE_API_KEY=...
           STRIPE_WEBHOOK_SECRET=...

        ▼

PaymentFactory.getProvider()
        │
        ├─ 'creem' → CreemProvider.createFromEnv()
        │                    │
        │                    └─ new Creem({ apiKey })
        │
        └─ 'stripe' → StripeProvider.createFromEnv()
                         │
                         └─ new Stripe(apiKey)
```
