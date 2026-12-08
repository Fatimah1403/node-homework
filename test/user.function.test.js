
require("dotenv").config();

const request = require("supertest");

// Protect the development database.
if (
  !process.env.TEST_DATABASE_URL ||
  process.env.TEST_DATABASE_URL === process.env.DATABASE_URL
) {
  throw new Error("A separate test database must be configured.");
}

process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;

const prisma = require("../db/prisma");
const { app, server } = require("../app");

let agent;
let saveRes;
let csrfToken;

const newUser = {
  name: "John Deere",
  email: "jdeere@example.com",
  password: "Pa$$word20",
};

// ============================================
// TEST DATABASE AND SERVER SETUP
// ============================================

beforeAll(async () => {
  await prisma.task.deleteMany();
  await prisma.user.deleteMany();

  agent = request.agent(app);
});

afterAll(async () => {
  await new Promise((resolve) => server.close(resolve));
  await prisma.$disconnect();
});

// ============================================
// USER REGISTRATION AND AUTHENTICATION
// ============================================

describe("register a user", () => {
  // Test 46: Register a new user.
  it("46. it creates the user entry", async () => {
    saveRes = await agent
      .post("/api/users/register")
      .set("X-Recaptcha-Test", process.env.RECAPTCHA_BYPASS)
      .send(newUser);

    expect(saveRes.status).toBe(201);
  });

  // Test 47: Verify the registered user's name.
  it("47. Registration returns an object with the expected name", () => {
    expect(saveRes.body.user.name).toBe(newUser.name);
  });

  // Test 48: Verify the CSRF token.
  it("48. The returned object includes a csrfToken", () => {
    expect(saveRes.body.csrfToken).toBeTruthy();
  });

  // Test 49: Log in as the registered user.
  it("49. You can logon as the newly registered user", async () => {
    saveRes = await agent
      .post("/api/users/logon")
      .send({
        email: newUser.email,
        password: newUser.password,
      });

    csrfToken = saveRes.body.csrfToken;

    expect(saveRes.status).toBe(200);
  });

  // Test 50: Verify authenticated access.
  it("50. The logged-in user can access the tasks endpoint", async () => {
    const res = await agent.get("/api/tasks");

    expect(res.status).not.toBe(401);
  });

  // Test 51: Log out using the CSRF token.
  it("51. You can log out", async () => {
    const res = await agent
      .post("/api/users/logoff")
      .set("X-CSRF-TOKEN", csrfToken);

    expect(res.status).toBe(200);
  });

  // Test 52: Verify that protected access is denied after logout.
  it("52. The logged-out user cannot access the tasks endpoint", async () => {
    const res = await agent.get("/api/tasks");

    expect(res.status).toBe(401);
  });
});
