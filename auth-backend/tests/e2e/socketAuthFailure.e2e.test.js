const request = require('supertest');
const app = require("../../server");
const {server} = require("../../server");
const connectSocket = require("../helpers/socket")
const { generateExpiredToken } = require("../helpers/generateExpiredToken")

const expectConnectionError = (socket) => {
    return new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
            socket.disconnect();
            reject(new Error("Expected connection error was not received"));
        }, 5000);

        socket.once("connect_error", (err) => {
            clearTimeout(timeout);
            socket.disconnect();
            resolve(err);
        });

        socket.connect();
    });
};
test("socket connection fails with invalid token", async () => {
    const socket = connectSocket("INVALID_TOKEN");

    const error = await expectConnectionError(socket);

    expect(error).toBeDefined();
});

test("socket connection fails without token", async () => {
    const { io } = require("socket.io-client");

    const socket = io("http://localhost:4000", {
        transports: ["websocket"],
        autoConnect: false,
    });

    const error = await expectConnectionError(socket);

    expect(error).toBeDefined();
});

test("socket connection fails with expired token", async () => {
    const expiredToken = generateExpiredToken();
    const socket = connectSocket(expiredToken);

    const error = await expectConnectionError(socket);

    expect(error).toBeDefined();
});