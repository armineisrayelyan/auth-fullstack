import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
    vus: 10,
    duration: "10s"
};
const BASE_URL = 'http://localhost:3001'

export default function() {
    const email = `user_${Date.now()}_${Math.random()}@test.com`;
    const password = "Test123";

    const registerRes = http.post(`${BASE_URL}/api/auth/register`, JSON.stringify({
        name: "Load User",
        email,
        password
    }), {
        headers: {
            'Content-Type': 'application/json'
        }
    });

    check(registerRes, {
        'register status is 201': (r) => r.status === 201,
    });
    if(registerRes.status !== 201){
        console.log('Register failed:', registerRes.body);
        return;
    }

    const loginRes = http.post(`${BASE_URL}/api/auth/login`, JSON.stringify({
        email,
        password
    }), {
        headers: {
            'Content-Type': 'application/json'
        }
    })

    check(loginRes, {
        'login status is 200': (r) => r.status === 200,
        'token received': (r) => JSON.parse(r.body).accessToken !== undefined,
    });
    if(loginRes.status !== 200){
        console.log('Login failed:', loginRes.body);
        return;
    }

    sleep(1);
}