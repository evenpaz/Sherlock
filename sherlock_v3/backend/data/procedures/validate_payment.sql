-- ============================================================
-- Procedure: validate_payment
-- Purpose  : Pre-authorisation validation and fraud scoring
--            for a payment attempt.
-- Called by: Checkout service before forwarding to Stripe.
-- ============================================================

DELIMITER $$

CREATE PROCEDURE validate_payment(
    IN  p_user_id    BIGINT UNSIGNED,
    IN  p_amount     INT UNSIGNED,
    IN  p_currency   CHAR(3),
    OUT p_valid      TINYINT,       -- 1 = pass, 0 = fail
    OUT p_fraud_score TINYINT,      -- 0-100 (0=clean, 100=certain fraud)
    OUT p_fail_reason VARCHAR(100)  -- NULL if valid
)
BEGIN
    DECLARE v_is_active      TINYINT DEFAULT 0;
    DECLARE v_failed_count   TINYINT DEFAULT 0;
    DECLARE v_locked_until   DATETIME DEFAULT NULL;
    DECLARE v_recent_fails   INT DEFAULT 0;
    DECLARE v_amount_limit   INT UNSIGNED;

    -- ── 1. Check user exists and is active ──────────────────────
    SELECT is_active, failed_login_count, locked_until
    INTO   v_is_active, v_failed_count, v_locked_until
    FROM   users
    WHERE  id = p_user_id
    LIMIT  1;

    IF v_is_active IS NULL THEN
        SET p_valid = 0, p_fail_reason = 'USER_NOT_FOUND';
        LEAVE validate_payment;
    END IF;

    IF v_is_active = 0 THEN
        SET p_valid = 0, p_fail_reason = 'USER_INACTIVE';
        LEAVE validate_payment;
    END IF;

    -- ── 2. Check account lockout ─────────────────────────────────
    IF v_locked_until IS NOT NULL AND v_locked_until > NOW() THEN
        SET p_valid = 0, p_fail_reason = 'ACCOUNT_LOCKED';
        LEAVE validate_payment;
    END IF;

    -- ── 3. Validate currency ─────────────────────────────────────
    IF p_currency NOT IN ('ILS', 'USD', 'EUR') THEN
        SET p_valid = 0, p_fail_reason = 'UNSUPPORTED_CURRENCY';
        LEAVE validate_payment;
    END IF;

    -- ── 4. Check per-transaction amount limit ────────────────────
    SET v_amount_limit = CASE p_currency
        WHEN 'ILS' THEN 5000000   -- ₪50,000 in agorot
        WHEN 'USD' THEN 1500000   -- $15,000 in cents
        WHEN 'EUR' THEN 1500000
        ELSE 1000000
    END;

    IF p_amount > v_amount_limit THEN
        SET p_valid = 0, p_fail_reason = 'EXCEEDS_TRANSACTION_LIMIT';
        LEAVE validate_payment;
    END IF;

    -- ── 5. Velocity check (≤5 failed payments in last 10 min) ────
    SELECT COUNT(*)
    INTO   v_recent_fails
    FROM   payments
    WHERE  user_id = p_user_id
      AND  status IN ('declined', 'blocked')
      AND  created_at >= DATE_SUB(NOW(), INTERVAL 10 MINUTE);

    IF v_recent_fails >= 5 THEN
        SET p_valid = 0, p_fail_reason = 'VELOCITY_LIMIT_EXCEEDED';
        LEAVE validate_payment;
    END IF;

    -- ── 6. Fraud scoring (simplified rule-based) ─────────────────
    -- Real implementation would call an ML model or Stripe Radar.
    -- Here we approximate with rule weights.
    SET p_fraud_score = 0;

    -- Add score for high amount
    IF p_amount > 100000 THEN SET p_fraud_score = p_fraud_score + 15; END IF;
    IF p_amount > 500000 THEN SET p_fraud_score = p_fraud_score + 20; END IF;

    -- Add score for recent failed attempts
    SET p_fraud_score = p_fraud_score + (v_recent_fails * 10);

    -- Cap at 100
    IF p_fraud_score > 100 THEN SET p_fraud_score = 100; END IF;

    -- Block if fraud score ≥ 70
    IF p_fraud_score >= 70 THEN
        SET p_valid = 0, p_fail_reason = 'FRAUD_SCORE_TOO_HIGH';
        LEAVE validate_payment;
    END IF;

    -- ── 7. All checks passed ─────────────────────────────────────
    SET p_valid = 1, p_fail_reason = NULL;

END$$

DELIMITER ;
