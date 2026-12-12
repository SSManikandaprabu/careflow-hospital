import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

const BASE_URL = process.env.TEST_API_URL || 'http://127.0.0.1:5001';

describe('CareFlow API Integration Tests', () => {
  it('GET /health returns healthy status', async () => {
    const res = await fetch(`${BASE_URL}/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'healthy');
  });

  it('GET /api/departments returns seeded departments', async () => {
    const res = await fetch(`${BASE_URL}/api/departments`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.ok(Array.isArray(body.data) && body.data.length >= 15);
  });

  it('GET /api/doctors returns seeded physicians', async () => {
    const res = await fetch(`${BASE_URL}/api/doctors`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.ok(Array.isArray(body.data) && body.data.length >= 18);
  });

  it('POST /api/auth/login authenticates Patient, Doctor, and Admin demo accounts', async () => {
    for (const [email, expectedRole] of [
      ['john.doe@gmail.com', 'PATIENT'],
      ['dr.marcus@careflow.com', 'DOCTOR'],
      ['admin@careflow.com', 'ADMIN'],
    ] as const) {
      const res = await fetch(`${BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: 'Password123!' }),
      });
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.equal(body.success, true);
      assert.equal(body.user.role, expectedRole);
      assert.ok(typeof body.token === 'string' && body.token.length > 20);
    }
  });

  it('Doctor Dr. Marcus has seeded appointments in /api/appointments/my', async () => {
    const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'dr.marcus@careflow.com', password: 'Password123!' }),
    });
    const { token } = await loginRes.json();

    const apptRes = await fetch(`${BASE_URL}/api/appointments/my`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(apptRes.status, 200);
    const apptBody = await apptRes.json();
    assert.equal(apptBody.success, true);
    assert.ok(Array.isArray(apptBody.data) && apptBody.data.length >= 2);
  });

  it('POST /api/pharmacy/dispense, /api/diagnostics/orders, and /api/emergency/dispatch persist records', async () => {
    const pharmRes = await fetch(`${BASE_URL}/api/pharmacy/dispense`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tokenNumber: 'TEST-PHARM-01',
        patientName: 'Test Patient',
        doctorName: 'Dr. Marcus Vance',
        items: [{ name: 'Tab. Amlodipine 5mg', quantity: 30, frequency: 'OD', priceINR: 65 }],
        totalAmount: 65,
      }),
    });
    assert.equal(pharmRes.status, 201);
    const pharmBody = await pharmRes.json();
    assert.equal(pharmBody.success, true);
    assert.equal(pharmBody.data.tokenNumber, 'TEST-PHARM-01');

    const labRes = await fetch(`${BASE_URL}/api/diagnostics/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        patientName: 'Test Patient',
        bookingDate: '2026-12-14',
        tests: [{ id: 'cbc', name: 'Complete Blood Count', category: 'Pathology', priceINR: 450 }],
        totalAmount: 450,
      }),
    });
    assert.equal(labRes.status, 201);
    const labBody = await labRes.json();
    assert.equal(labBody.success, true);
    assert.ok(labBody.data.orderNumber.startsWith('LAB-'));

    const sosRes = await fetch(`${BASE_URL}/api/emergency/dispatch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        callerName: 'Test Caller',
        phone: '+91 98765 00000',
        location: 'MG Road',
        emergencyType: 'Cardiac Emergency',
      }),
    });
    assert.equal(sosRes.status, 201);
    const sosBody = await sosRes.json();
    assert.equal(sosBody.success, true);
    assert.ok(sosBody.data.dispatchCode.startsWith('SOS-'));
  });
});
