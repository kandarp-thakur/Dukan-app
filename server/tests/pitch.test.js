const request = require('supertest');
const app = require('../src/app');
const { setupTestDB } = require('./setupTestDB');

setupTestDB();

const registerBusiness = async (suffix) => {
  const res = await request(app).post('/api/v1/auth/register').send({
    businessName: `PitchBiz ${suffix}`,
    name: `Founder ${suffix}`,
    email: `founder${suffix}@test.com`,
    password: 'secret123',
  });
  return res.body.data;
};

describe('Pitch Deck API', () => {
  it('supports publishing a pitch, public replies, meetings, funding pledges, and owner management', async () => {
    const founder = await registerBusiness('A');
    const other = await registerBusiness('B');

    // 1. Founder publishes a pitch
    const createRes = await request(app)
      .post('/api/v1/pitches')
      .set('Authorization', `Bearer ${founder.accessToken}`)
      .send({
        title: 'Smart Kirana Inventory',
        tagline: 'Automated restocking for local shops',
        problem: 'Manual stock tracking causes stockouts.',
        solution: 'Mobile-first POS with predictive alerts.',
        askAmount: 500000,
        equityOffered: '10%',
        stage: 'mvp',
      });
    expect(createRes.status).toBe(201);
    const pitchId = createRes.body.data.pitch._id;

    // 2. Public can list and view the pitch
    const listRes = await request(app).get('/api/v1/public/pitches');
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.pitches).toHaveLength(1);
    expect(listRes.body.data.pitches[0].title).toBe('Smart Kirana Inventory');

    // 3. Public user posts a reply
    const replyRes = await request(app)
      .post(`/api/v1/public/pitches/${pitchId}/replies`)
      .send({
        name: 'Angel Viewer',
        email: 'angel@example.com',
        message: 'Great traction! What is your monthly GMV?',
      });
    expect(replyRes.status).toBe(201);
    expect(replyRes.body.data.pitch.repliesCount).toBe(1);

    // 4. Public user requests a meeting
    const meetingRes = await request(app)
      .post(`/api/v1/public/pitches/${pitchId}/meetings`)
      .send({
        name: 'Priya VC',
        email: 'priya@vc.example.com',
        proposedDate: '2027-01-10T10:30:00.000Z',
        note: 'Let us discuss your seed round.',
      });
    expect(meetingRes.status).toBe(201);
    expect(meetingRes.body.data.pitch.meetingsCount).toBe(1);

    // 5. Public user pledges funding
    const fundingRes = await request(app)
      .post(`/api/v1/public/pitches/${pitchId}/fundings`)
      .send({
        investorName: 'Seed Fund India',
        investorEmail: 'invest@seedfund.example.com',
        amount: 250000,
        equityRequested: '5%',
        note: 'Subject to 15-min call.',
      });
    expect(fundingRes.status).toBe(201);
    expect(fundingRes.body.data.pitch.totalPledged).toBe(250000);

    // 6. Founder sees full details in /pitches/mine and confirms meeting + accepts funding
    const mineRes = await request(app)
      .get('/api/v1/pitches/mine')
      .set('Authorization', `Bearer ${founder.accessToken}`);
    expect(mineRes.status).toBe(200);
    const myPitch = mineRes.body.data.pitches[0];
    expect(myPitch.meetings).toHaveLength(1);
    expect(myPitch.fundings).toHaveLength(1);

    const confirmRes = await request(app)
      .patch(`/api/v1/pitches/${pitchId}/meetings/${myPitch.meetings[0]._id}`)
      .set('Authorization', `Bearer ${founder.accessToken}`)
      .send({ status: 'confirmed' });
    expect(confirmRes.status).toBe(200);
    expect(confirmRes.body.data.pitch.meetings[0].status).toBe('confirmed');

    const acceptRes = await request(app)
      .patch(`/api/v1/pitches/${pitchId}/fundings/${myPitch.fundings[0]._id}`)
      .set('Authorization', `Bearer ${founder.accessToken}`)
      .send({ status: 'accepted' });
    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.data.pitch.fundings[0].status).toBe('accepted');

    // 7. Another business cannot update or delete founder's pitch
    const forbiddenUpdate = await request(app)
      .patch(`/api/v1/pitches/${pitchId}`)
      .set('Authorization', `Bearer ${other.accessToken}`)
      .send({ title: 'Hijacked' });
    expect(forbiddenUpdate.status).toBe(404);
  });
});
