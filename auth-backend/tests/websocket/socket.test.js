const loginUser = require("../helpers/loginUser");
const createUser = require("../helpers/createUser");
const request = require("supertest");
const app = require("../../app");
const {
    server,
    io,
    waitForDisconnectUpdates
} = require("../../server");
const connectSocket = require("../helpers/socket");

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
    await new Promise((resolve) => {
        io.close(resolve);
    });

    await waitForDisconnectUpdates();
});


test("user connects to websocket with token", async () => {
    const login = await loginUser();
    const accessToken = login.body.accessToken;

    socket1 = connectSocket(accessToken);

    await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
            reject(new Error("Socket did not become ready"));
        }, 5000);

        socket1.once("ready", () => {
            clearTimeout(timeout);

            expect(socket1.connected).toBe(true);
            resolve();
        });

        socket1.once("connect_error", (error) => {
            clearTimeout(timeout);
            reject(error);
        });

        socket1.connect();
    });
});


test("user joins conversation room", async () => {
    const user1 = await loginUser();
    const user2 = await createUser();

    const conversationRes = await request(app)
        .post("/api/conversations")
        .set("Authorization", `Bearer ${user1.body.accessToken}`)
        .send({ userId: user2.id });

    const conversationId = conversationRes.body._id;

    socket1 = connectSocket(user1.body.accessToken);

    await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
            reject(new Error("Socket did not become ready"));
        }, 5000);

        socket1.once("ready", () => {
            clearTimeout(timeout);
            resolve();
        });

        socket1.once("connect_error", (error) => {
            clearTimeout(timeout);
            reject(error);
        });

        socket1.connect();
    });

    await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
            reject(new Error("conversationUpdated was not received"));
        }, 5000);

        socket1.once("conversationUpdated", (updatedConversation) => {
            clearTimeout(timeout);

            try {
                expect(updatedConversation._id.toString()).toBe(conversationId);
                resolve();
            } catch (error) {
                reject(error);
            }
        });

        socket1.emit("joinConversation", conversationId);
    });
});


test("message is broadcast to conversation participants", async () => {
    const user1 = await loginUser();
    const user2 = await loginUser();

    const conversation = await request(app)
        .post("/api/conversations")
        .set("Authorization", `Bearer ${user1.body.accessToken}`)
        .send({
            userId: user2.body.user._id
        });

    const conversationId = conversation.body._id;

    socket1 = connectSocket(user1.body.accessToken);
    socket2 = connectSocket(user2.body.accessToken);

    await Promise.all([socket1, socket2].map((socket) => {
        return new Promise((resolve, reject) => {
            const timeout = setTimeout(() => {
                reject(new Error("Socket did not become ready"));
            }, 5000);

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
    }));

    await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
            reject(new Error("Message was not received"));
        }, 10000);

        let messageReceived = false;
        let conversationUpdated = false;

        socket2.once("newMessage", (message) => {
            try {
                expect(message.text).toBe("Hello");
                messageReceived = true;

                if (conversationUpdated) {
                    clearTimeout(timeout);
                    resolve();
                }
            } catch (error) {
                clearTimeout(timeout);
                reject(error);
            }
        });

        socket2.once("conversationUpdated", (updatedConversation) => {
            try {
                expect(
                    updatedConversation.unreadCount[user2.body.user._id]
                ).toBe(1);

                expect(updatedConversation.lastMessage.text).toBe("Hello");

                conversationUpdated = true;

                if (messageReceived) {
                    clearTimeout(timeout);
                    resolve();
                }
            } catch (error) {
                clearTimeout(timeout);
                reject(error);
            }
        });

        socket1.emit("sendMessage", {
            conversationId,
            text: "Hello"
        });
    });
});


test("markAsRead resets unreadCount", async () => {
    const user1 = await loginUser();
    const user2 = await loginUser();

    const conversation = await request(app)
        .post("/api/conversations")
        .set("Authorization", `Bearer ${user1.body.accessToken}`)
        .send({ userId: user2.body.user._id });

    expect(conversation.status).toBe(200);

    const conversationId = conversation.body._id;

    socket1 = connectSocket(user1.body.accessToken);

    await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
            reject(new Error("Socket did not become ready"));
        }, 5000);

        socket1.once("ready", () => {
            clearTimeout(timeout);
            resolve();
        });

        socket1.once("connect_error", (error) => {
            clearTimeout(timeout);
            reject(error);
        });

        socket1.connect();
    });

    await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
            reject(new Error("conversationUpdated was not received"));
        }, 5000);

        socket1.once("conversationUpdated", (updatedConversation) => {
            clearTimeout(timeout);

            try {
                expect(
                    updatedConversation.unreadCount[user1.body.user._id]
                ).toBe(0);

                resolve();
            } catch (error) {
                reject(error);
            }
        });

        socket1.emit("markAsRead", conversationId);
    });
});
