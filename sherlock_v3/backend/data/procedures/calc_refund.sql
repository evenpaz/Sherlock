-- ============================================================
-- Procedure: calc_refund
-- Purpose  : Calculates the eligible refund amount for a
--            payment and validates refund eligibility rules.
-- Called by: Refund service before submitting to Stripe.
-- ============================================================

DELIMITER $$

CREATE PROCEDURE calc_refund(
    IN  p_payment_id    BIGINT UNSIGNED,
    IN  p_requested_amt INT UNSIGNED,    -- 0 = full refund
    IN  p_reason        VARCHAR(50),
    OUT p_eligible      TINYINT,         -- 1=eligible, 0=not eligible
    OUT p_refund_amount INT UNSIGNED,    -- actual amount to refund
    OUT p_fail_reason   VARCHAR(200)     -- NULL if eligible
)
BEGIN
    DECLARE v_status        VARCHAR(20);
    DECLARE v_amount        INT UNSIGNED DEFAULT 0;
    DECLARE v_created_at    DATETIME;
    DECLARE v_already_refunded INT UNSIGNED DEFAULT 0;
    DECLARE v_days_since    INT DEFAULT 0;
    DECLARE v_max_refund    INT UNSIGNED;

    -- ── 1. Fetch the original payment ───────────────────────────
    SELECT status, amount, created_at
    INTO   v_status, v_amount, v_created_at
    FROM   payments
    WHERE  id = p_payment_id
    LIMIT  1;

    IF v_status IS NULL THEN
        SET p_eligible = 0, p_fail_reason = 'PAYMENT_NOT_FOUND';
        LEAVE calc_refund;
    END IF;

    -- ── 2. Check payment status allows refund ────────────────────
    IF v_status NOT IN ('succeeded', 'captured') THEN
        SET p_eligible = 0,
            p_fail_reason = CONCAT('INVALID_PAYMENT_STATUS:', v_status);
        LEAVE calc_refund;
    END IF;

    -- ── 3. Check 180-day eligibility window ──────────────────────
    SET v_days_since = DATEDIFF(NOW(), v_created_at);
    IF v_days_since > 180 THEN
        SET p_eligible = 0,
            p_fail_reason = CONCAT('REFUND_WINDOW_EXPIRED: ', v_days_since, ' days');
        LEAVE calc_refund;
    END IF;

    -- ── 4. Calculate already-refunded amount ─────────────────────
    SELECT COALESCE(SUM(amount), 0)
    INTO   v_already_refunded
    FROM   refund_requests
    WHERE  payment_id = p_payment_id
      AND  status IN ('pending', 'succeeded');

    SET v_max_refund = v_amount - v_already_refunded;

    IF v_max_refund = 0 THEN
        SET p_eligible = 0, p_fail_reason = 'ALREADY_FULLY_REFUNDED';
        LEAVE calc_refund;
    END IF;

    -- ── 5. Determine refund amount ───────────────────────────────
    IF p_requested_amt = 0 THEN
        -- Full refund of remaining amount
        SET p_refund_amount = v_max_refund;
    ELSEIF p_requested_amt > v_max_refund THEN
        SET p_eligible = 0,
            p_fail_reason = CONCAT(
                'REQUESTED_AMOUNT_EXCEEDS_REMAINING: max=', v_max_refund
            );
        LEAVE calc_refund;
    ELSE
        SET p_refund_amount = p_requested_amt;
    END IF;

    -- ── 6. Validate reason code ──────────────────────────────────
    IF p_reason NOT IN ('customer_request', 'duplicate', 'fraudulent') THEN
        SET p_eligible = 0, p_fail_reason = 'INVALID_REFUND_REASON';
        LEAVE calc_refund;
    END IF;

    -- ── 7. All checks passed ─────────────────────────────────────
    SET p_eligible = 1, p_fail_reason = NULL;

END$$

DELIMITER ;
