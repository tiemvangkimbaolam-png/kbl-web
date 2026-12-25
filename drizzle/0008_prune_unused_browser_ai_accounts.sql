-- Remove unused legacy Chrome-extension browser AI accounts and stale browser commands.
-- Eliminates ~70,000+ D1 heartbeat row writes/day while preserving worker/pos-binding (POS sync)
-- and all POS prices, products, pawn/warranty lookups, articles, receipts, and customer records.
DELETE FROM records WHERE kind = 'account';
DELETE FROM records WHERE kind = 'command';
