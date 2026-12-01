const request = require("supertest");
const app = require("../../app");
const {server} = require("../../server");
const connectSocket = require("../helpers/socket")
const loginUser = require("../helpers/loginUser");

let httpServer;
let socket1;
let socket2;
beforeAll((done) => {
    httpServer = server.listen(4000, done);
});

afterEach(() => {
    socket1?.disconnect();
    socket2?.disconnect();

    socket1 = null;
    socket2 = null;
});

afterAll(async () => {
    if (httpServer?.listening) {
        await new Promise((resolve, reject) => {
            httpServer.close((error) => {
                if (error) reject(error);
                else resolve();
            });
        });
    }
});

test("full chat flow (E2E)", async () => {
    const email1 = `user1_${Date.now()}@test.com`;
    const email2 = `user2_${Date.now()}@test.com`;
    await request(app)
        .post("/api/auth/register")
        .send({
            name: "User1",
            email: email1,
            password: "password1",
        })

    await request(app)
        .post("/api/auth/register")
        .send({
            name: "User2",
            email: email2,
            password: "password2",
        })

    const user1Login = await request(app)
        .post("/api/auth/login")
        .send({
            email: email1,
            password: "password1"
        })

    const user2Login = await request(app)
        .post("/api/auth/login")
        .send({
            email: email2,
            password: "password2"
        })

    const token1 = user1Login.body.accessToken;
    const token2 = user2Login.body.accessToken;
    const conversation = await request(app)
        .post("/api/conversations")
        .set("Authorization", `Bearer ${token1}`)
        .send({
            userId: user2Login.body.user._id
        })

    const conversationId = conversation.body._id

    socket1 = connectSocket(token1);
    socket2 = connectSocket(token2);

    const waitForReady = (socket) => {
        return new Promise((resolve, reject) => {
            const timeout = setTimeout(() => {
                reject(new Error("Socket ready timeout"));
            }, 10000);

            socket.once("ready", () => {
                clearTimeout(timeout);
                resolve();
            });

            socket.once("connect_error", (error) => {
                clearTimeout(timeout);
                reject(error);
            });

            socket.connect();
        });
    };

    await Promise.all([
        waitForReady(socket1),
        waitForReady(socket2),
    ]);

    await new Promise((resolve, reject) => {
        let messageReceived = false;

        const timeout = setTimeout(() => {
            reject(new Error(
                `Chat flow timeout. Message received: ${messageReceived}`
            ));
        }, 20000);

        socket2.once("newMessage", (message) => {
            expect(message.text).toBe("Hello");
            messageReceived = true;
        });

        socket2.on("conversationUpdated", (conv) => {
            const unread = conv.unreadCount[user2Login.body.user._id];

            if (messageReceived && unread === 1) {
                expect(conv.lastMessage.text).toBe("Hello");
                socket2.emit("markAsRead", conversationId);
            }

            if (messageReceived && unread === 0) {
                clearTimeout(timeout);
                resolve();
            }
        });

        socket1.emit("sendMessage", {
            conversationId,
            text: "Hello",
        });
    });
})
test("user receives message from another conversation without joining it", async () => {
    const user1 = await loginUser();
    const user2 = await loginUser();

    const conversation = await request(app)
        .post("/api/conversations")
        .set("Authorization", `Bearer ${user1.body.accessToken}`)
        .send({ userId: user2.body.user._id });

    expect(conversation.status).toBe(200);
    expect(conversation.body._id).toBeDefined();

    const conversationId = conversation.body._id;
    socket1 = connectSocket(user1.body.accessToken);
    socket2 = connectSocket(user2.body.accessToken);

    const connectAndWait = (socket) => new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
            reject(new Error("Socket did not become ready"));
        }, 10000);

        socket.once("ready", () => {
            clearTimeout(timeout);
            resolve();
        });

        socket.once("connect_error", (error) => {
            clearTimeout(timeout);
            reject(error);
        });

        socket.connect();
    });

    await Promise.all([
        connectAndWait(socket1),
        connectAndWait(socket2),
    ]);
    await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
            reject(new Error("Message was not received within 20 seconds"));
        }, 20000);

        socket2.once("newMessage", (message) => {
            clearTimeout(timeout);

            try {
                expect(message.text).toEqual("Hello from another conversation");
                resolve();
            } catch (error) {
                reject(error);
            }
        });

        socket1.emit("sendMessage", {
            conversationId,
            text: "Hello from another conversation",
        });
    });
})
test("user not in conversation cannot send message", async () => {

    const user1 = await loginUser();
    const user2 = await loginUser();
    const user3 = await loginUser();

    const conversation = await request(app)
        .post("/api/conversations")
        .set("Authorization", `Bearer ${user1.body.accessToken}`)
        .send({ userId: user2.body.user._id });

    const conversationId = conversation.body._id;

    const socket3 = connectSocket(user3.body.accessToken);

    await new Promise((resolve, reject) => {

        const timeout = setTimeout(() => {
            socket3.disconnect();
            resolve()
        }, 3000);

        socket3.on("connect", () => {
            socket3.emit("sendMessage", {
                conversationId,
                text: "Hacker message"
            });
        });

        socket3.on("newMessage", (message) => {
            clearTimeout(timeout);
            socket3.disconnect();
            reject(new Error("Unauthorized message delivered"));
        });

    });

});
test("should not create duplicate conversation", async () => {

    const user1 = await loginUser();
    const user2 = await loginUser();

    const res1 = await request(app)
        .post("/api/conversations")
        .set("Authorization", `Bearer ${user1.body.accessToken}`)
        .send({ userId: user2.body.user._id });

    const res2 = await request(app)
        .post("/api/conversations")
        .set("Authorization", `Bearer ${user1.body.accessToken}`)
        .send({ userId: user2.body.user._id });

    expect(res1.body._id).toBe(res2.body._id);
});