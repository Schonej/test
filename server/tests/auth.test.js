// server/tests/auth.test.js
const request = require('supertest');
const app = require('../app'); // Adjust the path if needed

describe('Authentication Endpoints', () => {
  let testUserEmail = `testuser_${Date.now()}@example.com`;
  let testUserPassword = 'password123';
  let token;

  it('should register a new user', async () => {
    const res = await request(app)
      .post('/auth/register')
      .send({
        name: 'Test User',
        email: testUserEmail,
        password: testUserPassword,
        nickname: 'Tester',
        sex: 'male',
        is_deaf: false,
        is_blind: false,
        accommodations: 'None',
        weight: 140,
        experience_years: 2,
        school_grade: '10',
        wrestling_club: 'Test Club',
        weight_class: '140 lbs',
        wrestling_style: 'Folkstyle'
      });
    expect(res.statusCode).toEqual(201);
    expect(res.body.user).toHaveProperty('id');
  });

  it('should login the user and return a token', async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({
        email: testUserEmail,
        password: testUserPassword
      });
    expect(res.statusCode).toEqual(200);
    expect(res.body).toHaveProperty('token');
    token = res.body.token;
  });

  // You can add more tests here as needed.
});
