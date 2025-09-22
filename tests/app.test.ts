// Test for People API
import request from 'supertest';
import app from '../src/app';

describe('People API', () => {
    test('GET / should return welcome message', async () => {
        const response = await request(app).get('/');
        expect(response.status).toBe(200);
        expect(response.body.message).toBe('People API is running!');
    });

    test('GET /people should return empty array', async () => {
        const response = await request(app).get('/people');
        expect(response.status).toBe(200);
        expect(response.body.people).toEqual([]);
    });
});
