// server/tests/users.test.js
const request = require('supertest');
const app = require('../app');

describe('User Profile Endpoints', () => {
  let token;
  let testUserEmail = `profileuser_${Date.now()}@example.com`;
  let testUserPassword = 'profilepass';

  // Register and login a user before running profile tests
  beforeAll(async () => {
    // Register user
    await request(app)
      .post('/auth/register')
      .send({
        name: 'Profile User',
        email: testUserEmail,
        password: testUserPassword,
        nickname: 'Prof',
        sex: 'female',
        is_deaf: false,
        is_blind: false,
        accommodations: 'None',
        weight: 120,
        experience_years: 1,
        school_grade: '9',
        wrestling_club: 'Profile Club',
        weight_class: '120 lbs',
        wrestling_style: 'Folkstyle'
      });
      
    // Login user to get token
    const res = await request(app)
      .post('/auth/login')
      .send({
        email: testUserEmail,
        password: testUserPassword
      });
    token = res.body.token;
  });

  it('should retrieve the authenticated user profile', async () => {
    const res = await request(app)
      .get('/users/profile')
      .set('Authorization', `Bearer ${token}`);
    expect(res.statusCode).toEqual(200);
    expect(res.body.user).toHaveProperty('email', testUserEmail);
    expect(res.body.user).toHaveProperty('sex');
  });

  it('should update the authenticated user profile', async () => {
    const res = await request(app)
      .put('/users/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({
        nickname: 'UpdatedProf',
        accommodations: 'Wheelchair access required'
      });
    expect(res.statusCode).toEqual(200);
    expect(res.body.user).toHaveProperty('nickname', 'UpdatedProf');
    expect(res.body.user).toHaveProperty('accommodations', 'Wheelchair access required');
  });
});
