const { CouponError, calculateCoupon } = require('../src/utils/coupon');

describe('Coupon module', () => {
  it('returns no discount when no coupon is provided', () => {
    expect(calculateCoupon(800)).toEqual({
      couponCode: null,
      discount: 0,
      discountedSubtotal: 800
    });
  });

  it('applies FLOWER100 at its minimum subtotal and normalizes letter case', () => {
    expect(calculateCoupon(800, 'flower100')).toEqual({
      couponCode: 'FLOWER100',
      discount: 100,
      discountedSubtotal: 700
    });
  });

  it('rejects FLOWER100 below its minimum subtotal', () => {
    expect(() => calculateCoupon(799, 'FLOWER100')).toThrow(CouponError);
  });

  it.each([
    [1000, 100],
    [1234, 123],
    [3500, 300]
  ])('rounds and caps SPRING10 discount for subtotal %i', (subtotal, discount) => {
    expect(calculateCoupon(subtotal, 'SPRING10').discount).toBe(discount);
  });

  it('rejects unknown, expired, and malformed coupon codes', () => {
    for (const couponCode of ['UNKNOWN', 'SUMMER50', '', null, 123]) {
      expect(() => calculateCoupon(1000, couponCode)).toThrow(CouponError);
    }
  });
});
