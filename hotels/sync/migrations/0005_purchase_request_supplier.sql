-- Add the suggested supplier to each purchase request.
-- Existing requests remain valid with a NULL supplier.
ALTER TABLE saas_purchase_requests ADD COLUMN supplier TEXT;
