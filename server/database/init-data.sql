-- 插入基础演示数据

INSERT INTO users (id, email, password, nickname, avatar, email_verified, source, platform, last_login_at, login_count, status, created_at, updated_at) VALUES (1, 'demo@app.com', '$scrypt$16384$8$1$64$e4d567edf614098777ddc5d216617f645d8202d54069c0d99ed014e27c377b64$0d0c1672c6c8f43af64150f06b7778b7a201d0fac95cae363a04a239408a55e55f8a6c389713602aae6c9a89f0184ede525503448119dd2da42accc843e3777a', 'demo', 'https://cos.ai-photos.art/nuxt-saas-boot/avatars/1/1763630866303_2.png', 'active', 'direct', 'web', '2025-11-20 09:27:23', 1, 'active', '2025-11-20 17:27:23', '2025-11-20 09:27:49');
INSERT INTO credit_packages (id, name, credits, price, currency, is_active, sort_order, product_id, created_at, updated_at,provider) VALUES (1, '【by creem】体验积分包', 100, '5', 'USD', 'active', 1, 'prod_6sPJpZAlXtfbonBqzoh1oK', '2025-11-20 17:29:56', '2025-11-20 17:29:56','creem');
INSERT INTO pricing_plans (id, name, description, price, currency, `interval`, features, credits_included, is_active, sort_order, product_id, created_at, updated_at,provider) VALUES (1, '【by creem】Premium MONTH', null, '14.90', 'USD', 'monthly', '["Access to all templates", "HD image generation support", "No watermark, no ads", "Priority processing"]', 400, 'active', 1, 'prod_14FovBOHi5tdvd7jUQZWk3', '2025-09-23 17:14:39', '2025-09-26 14:10:27','creem');
INSERT INTO pricing_plans (id, name, description, price, currency, `interval`, features, credits_included, is_active, sort_order, product_id, created_at, updated_at,provider) VALUES (2, '【by creem】Premium YEAR', null, '149.90', 'USD', 'yearly', '["Access to all templates", "HD image generation support", "No watermark, no ads", "Priority processing"]', 1000, 'active', 10, 'prod_6SlLa0dO5iYRgbycjdb1OB', '2025-09-23 17:14:39', '2025-09-26 14:10:27','creem');

-- 插入订阅相关数据

INSERT INTO subscriptions (id, user_id, plan_id, status, current_period_start, current_period_end, cancel_at_period_end, canceled_at, subscription_id, created_at, updated_at,provider) VALUES (1, 1, 1, 'active', '2025-12-30 17:34:56', '2026-01-30 17:35:00', 'no', null, 'sub_4Jvdr2F9R8GCZAsPrzad0p', '2025-12-30 17:35:29', '2025-12-30 17:35:29','creem');
INSERT INTO credit_accounts (id, user_id, total_balance, purchased_balance, subscription_balance, total_earned, total_spent, last_earned_at, last_spent_at, version, created_at, updated_at) VALUES (1, 1, 100000, 0, 10000, 0, 0, '2025-11-20 17:37:53', '2025-11-20 17:37:56', 1, '2025-11-20 17:38:07', '2025-11-20 17:38:07');
INSERT INTO payments (id, user_id, product_id, product_type, amount, currency, status, provider, provider_id, metadata, note, created_at, updated_at) VALUES (1, 1, 1, 'subscription', '15', 'USD', 'succeeded', 'creem', 'creem-aga2252', null, '购买订阅计划', '2025-11-20 17:37:11', '2025-11-20 17:37:11');


