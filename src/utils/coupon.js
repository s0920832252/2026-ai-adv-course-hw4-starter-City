const COUPONS = Object.freeze({
  FLOWER100: Object.freeze({
    type: 'fixed',
    amount: 100,
    minimumSubtotal: 800
  }),
  SPRING10: Object.freeze({
    type: 'percentage',
    percentage: 10,
    maximumDiscount: 300
  }),
  SUMMER50: Object.freeze({
    active: false
  })
});

class CouponError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'CouponError';
    this.code = code;
  }
}

function calculateCoupon(subtotal, couponCode) {
  if (!Number.isSafeInteger(subtotal) || subtotal < 0) {
    throw new TypeError('subtotal 必須為非負整數');
  }

  if (couponCode === undefined) {
    return { couponCode: null, discount: 0, discountedSubtotal: subtotal };
  }

  if (typeof couponCode !== 'string' || couponCode.trim() === '') {
    throw new CouponError('INVALID_COUPON', '優惠碼無效');
  }

  const normalizedCode = couponCode.trim().toUpperCase();
  const coupon = COUPONS[normalizedCode];

  if (!coupon) {
    throw new CouponError('INVALID_COUPON', '優惠碼無效');
  }

  if (coupon.active === false) {
    throw new CouponError('COUPON_EXPIRED', '優惠碼已失效');
  }

  if (coupon.minimumSubtotal !== undefined && subtotal < coupon.minimumSubtotal) {
    throw new CouponError('COUPON_MINIMUM_NOT_MET', `商品小計需滿 ${coupon.minimumSubtotal} 元才能使用此優惠碼`);
  }

  const discount = coupon.type === 'fixed'
    ? coupon.amount
    : Math.min(Math.round(subtotal * coupon.percentage / 100), coupon.maximumDiscount);

  return {
    couponCode: normalizedCode,
    discount,
    discountedSubtotal: subtotal - discount
  };
}

module.exports = { CouponError, calculateCoupon };
