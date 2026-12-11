const { app, request, getAdminToken, registerUser } = require('./setup');

const ORDER_DETAILS = {
  recipientName: '測試收件人',
  recipientEmail: 'orders@example.com',
  recipientAddress: '台北市測試路 1 號',
  shippingMethod: 'home_delivery',
  isRemoteArea: false,
  isExpress: false
};

let productSequence = 0;

async function createProduct(adminToken, stock = 100) {
  productSequence += 1;
  const res = await request(app)
    .post('/api/admin/products')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ name: `訂單列表測試商品 ${productSequence}`, price: 100, stock });

  expect(res.status).toBe(201);
  return res.body.data.id;
}

async function createOrder(token, productId) {
  const cartRes = await request(app)
    .post('/api/cart')
    .set('Authorization', `Bearer ${token}`)
    .send({ productId, quantity: 1 });
  expect(cartRes.status).toBe(200);

  const orderRes = await request(app)
    .post('/api/orders')
    .set('Authorization', `Bearer ${token}`)
    .send(ORDER_DETAILS);
  expect(orderRes.status).toBe(201);
  return orderRes.body.data;
}

async function createOrders(token, productId, count) {
  const orders = [];
  for (let index = 0; index < count; index += 1) {
    orders.push(await createOrder(token, productId));
  }
  return orders;
}

describe('Member order list filters and pagination', () => {
  let adminToken;

  beforeAll(async () => {
    adminToken = await getAdminToken();
  });

  it('defaults to page 1 with 10 orders and caps limit at 50', async () => {
    const member = await registerUser();
    const productId = await createProduct(adminToken, 12);
    await createOrders(member.token, productId, 12);

    const defaultPage = await request(app)
      .get('/api/orders')
      .set('Authorization', `Bearer ${member.token}`);

    expect(defaultPage.status).toBe(200);
    expect(defaultPage.body).toMatchObject({ error: null });
    expect(defaultPage.body.data.orders).toHaveLength(10);
    expect(defaultPage.body.data.pagination).toEqual({
      page: 1, limit: 10, total: 12, totalPages: 2
    });
    const timestamps = defaultPage.body.data.orders.map(order => order.created_at);
    expect([...timestamps].sort().reverse()).toEqual(timestamps);

    const thirdPage = await request(app)
      .get('/api/orders?page=3&limit=5')
      .set('Authorization', `Bearer ${member.token}`);
    expect(thirdPage.status).toBe(200);
    expect(thirdPage.body.data.orders).toHaveLength(2);
    expect(thirdPage.body.data.pagination).toEqual({
      page: 3, limit: 5, total: 12, totalPages: 3
    });

    const capped = await request(app)
      .get('/api/orders?limit=100')
      .set('Authorization', `Bearer ${member.token}`);
    expect(capped.body.data.pagination.limit).toBe(50);
    expect(capped.body.data.orders).toHaveLength(12);
  });

  it('filters the current member orders by status', async () => {
    const member = await registerUser();
    const productId = await createProduct(adminToken, 3);
    const orders = await createOrders(member.token, productId, 3);
    const paidRes = await request(app)
      .patch(`/api/orders/${orders[1].id}/pay`)
      .set('Authorization', `Bearer ${member.token}`)
      .send({ action: 'success' });
    expect(paidRes.status).toBe(200);

    const paid = await request(app)
      .get('/api/orders?status=paid')
      .set('Authorization', `Bearer ${member.token}`);
    expect(paid.status).toBe(200);
    expect(paid.body.data.orders.map(order => order.id)).toEqual([orders[1].id]);
    expect(paid.body.data.pagination.total).toBe(1);

    const pending = await request(app)
      .get('/api/orders?status=pending')
      .set('Authorization', `Bearer ${member.token}`);
    expect(pending.body.data.orders).toHaveLength(2);
    expect(pending.body.data.orders.every(order => order.status === 'pending')).toBe(true);
  });

  it('rejects unsupported status and non-positive or non-integer pagination values', async () => {
    const member = await registerUser();

    for (const query of [
      '?status=unknown', '?status=', '?page=0', '?page=1.5',
      '?page=9007199254740991', '?limit=-1', '?limit=0'
    ]) {
      const res = await request(app)
        .get(`/api/orders${query}`)
        .set('Authorization', `Bearer ${member.token}`);
      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({
        data: null,
        error: 'VALIDATION_ERROR'
      });
    }
  });

  it('only counts and returns orders belonging to the authenticated member', async () => {
    const member = await registerUser();
    const otherMember = await registerUser();
    const productId = await createProduct(adminToken, 5);
    const mine = await createOrders(member.token, productId, 2);
    await createOrders(otherMember.token, productId, 3);

    const res = await request(app)
      .get('/api/orders')
      .set('Authorization', `Bearer ${member.token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.pagination.total).toBe(2);
    expect(res.body.data.orders.map(order => order.id).sort())
      .toEqual(mine.map(order => order.id).sort());
  });
});
