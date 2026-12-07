
require("dotenv").config();

// Protect the development database.
if (
  !process.env.TEST_DATABASE_URL ||
  process.env.TEST_DATABASE_URL === process.env.DATABASE_URL
) {
  throw new Error("A separate test database must be configured.");
}

process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;

const prisma = require("../db/prisma");
const httpMocks = require("node-mocks-http");
const EventEmitter = require("events").EventEmitter;

const {
  index,
  show,
  create,
  update,
  deleteTask,
} = require("../controllers/taskController");

const waitForRouteHandlerCompletion = require(
  "./waitForRouteHandlerCompletion"
);

// Shared test variables.
let user1 = null;
let user2 = null;
let saveRes = null;
let saveData = null;
let saveTaskId = null;

// ============================================
// TEST DATABASE SETUP
// ============================================

beforeAll(async () => {
  await prisma.task.deleteMany();
  await prisma.user.deleteMany();

  user1 = await prisma.user.create({
    data: {
      name: "Bob",
      email: "bob@sample.com",
      hashedPassword: "nonsense",
    },
  });

  user2 = await prisma.user.create({
    data: {
      name: "Alice",
      email: "alice@sample.com",
      hashedPassword: "nonsense",
    },
  });
});

afterAll(async () => {
  await prisma.$disconnect();
});

// ============================================
// TASK CREATION TESTS
// ============================================

describe("testing task creation", () => {
  // Test 14: Reject a missing user ID.
  it("14. cant create a task without a user id", async () => {
    const req = httpMocks.createRequest({
      method: "POST",
      body: {
        title: "first task",
      },
    });

    const res = httpMocks.createResponse({
      eventEmitter: EventEmitter,
    });

    expect.assertions(1);

    try {
      await waitForRouteHandlerCompletion(create, req, res);
    } catch (e) {
      expect(e.name).toBe("TypeError");
    }
  });

  // Test 15: Reject a nonexistent user ID.
  it("15. You can't create a task with a bogus user id", async () => {
    const req = httpMocks.createRequest({
      method: "POST",
      body: {
        title: "first task",
      },
    });

    req.user = { id: -1 };

    const res = httpMocks.createResponse({
      eventEmitter: EventEmitter,
    });

    expect.assertions(1);

    try {
      await waitForRouteHandlerCompletion(create, req, res);
    } catch (e) {
      expect(e.name).toBe("PrismaClientKnownRequestError");
    }
  });

  // Test 16: Successfully create a task.
  it("16. If you have a valid user id, create() succeeds", async () => {
    const req = httpMocks.createRequest({
      method: "POST",
      body: {
        title: "first task",
      },
    });

    req.user = { id: user1.id };

    saveRes = httpMocks.createResponse({
      eventEmitter: EventEmitter,
    });

    await waitForRouteHandlerCompletion(create, req, saveRes);

    expect(saveRes.statusCode).toBe(201);
  });

  // Test 17: Verify the returned title.
  it("17. The returned task has the correct title", () => {
    saveData = saveRes._getJSONData();

    expect(saveData.title).toBe("first task");
  });

  // Test 18: Verify the default completion status.
  it("18. The returned task has isCompleted set to false", () => {
    expect(saveData.isCompleted).toBe(false);
  });

  // Test 19: Prevent unnecessary data exposure.
  it("19. The returned task does not include the userId", () => {
    saveTaskId = saveData.id;

    expect(saveData.userId).toBeUndefined();
  });
});

// ============================================
// TASK RETRIEVAL TESTS
// ============================================

describe("test getting created tasks", () => {
  // Test 20: Reject retrieval without a user ID.
  it("20. Can't get tasks without a user id", async () => {
    const req = httpMocks.createRequest({
      method: "GET",
    });

    const res = httpMocks.createResponse({
      eventEmitter: EventEmitter,
    });

    expect.assertions(1);

    try {
      await waitForRouteHandlerCompletion(index, req, res);
    } catch (e) {
      expect(e.name).toBe("TypeError");
    }
  });

  // Test 21: Bob can retrieve his tasks.
  it("21. If you use user1's id on index() the call returns a 200 status.", async () => {
    const req = httpMocks.createRequest({
      method: "GET",
    });

    req.user = { id: user1.id };

    saveRes = httpMocks.createResponse({
      eventEmitter: EventEmitter,
    });

    await waitForRouteHandlerCompletion(index, req, saveRes);

    expect(saveRes.statusCode).toBe(200);
  });

  // Test 22: Exactly one task is returned.
  it("22. The returned object has a tasks array of length 1.", () => {
    saveData = saveRes._getJSONData();

    expect(saveData.tasks).toHaveLength(1);
  });

  // Test 23: Verify the retrieved task title.
  it("23. The title in the first array object is as expected", () => {
    expect(saveData.tasks[0].title).toBe("first task");
  });

  // Test 24: Verify that userId is excluded.
  it("24. The first array object does not contain a userId", () => {
    expect(saveData.tasks[0].userId).toBeUndefined();
  });

  // Test 25: Alice cannot retrieve Bob's tasks.
  it("25. Getting tasks using user2's id returns a 404", async () => {
    const req = httpMocks.createRequest({
      method: "GET",
    });

    req.user = { id: user2.id };

    const res = httpMocks.createResponse({
      eventEmitter: EventEmitter,
    });

    await waitForRouteHandlerCompletion(index, req, res);

    expect(res.statusCode).toBe(404);
  });

  // Test 26: Bob can retrieve his individual task.
  it("26. User1 can retrieve the created task using show()", async () => {
    const req = httpMocks.createRequest({
      method: "GET",
      params: {
        id: saveTaskId.toString(),
      },
    });

    req.user = { id: user1.id };

    const res = httpMocks.createResponse({
      eventEmitter: EventEmitter,
    });

    await waitForRouteHandlerCompletion(show, req, res);

    expect(res.statusCode).toBe(200);
  });

  // Test 27: Alice cannot retrieve Bob's individual task.
  it("27. User2 cannot retrieve user1's task", async () => {
    const req = httpMocks.createRequest({
      method: "GET",
      params: {
        id: saveTaskId.toString(),
      },
    });

    req.user = { id: user2.id };

    const res = httpMocks.createResponse({
      eventEmitter: EventEmitter,
    });

    await waitForRouteHandlerCompletion(show, req, res);

    expect(res.statusCode).toBe(404);
  });
});

// ============================================
// TASK UPDATE AND DELETION TESTS
// ============================================

describe("testing task update and deletion", () => {
  // Test 28: Bob can update his task.
  it("28. User1 can set the task to isCompleted true", async () => {
    const req = httpMocks.createRequest({
      method: "PATCH",
      params: {
        id: saveTaskId.toString(),
      },
      body: {
        isCompleted: true,
      },
    });

    req.user = { id: user1.id };

    const res = httpMocks.createResponse({
      eventEmitter: EventEmitter,
    });

    await waitForRouteHandlerCompletion(update, req, res);

    expect(res._getJSONData().isCompleted).toBe(true);
  });

  // Test 29: Alice cannot update Bob's task.
  it("29. User2 cannot update user1's task", async () => {
    const req = httpMocks.createRequest({
      method: "PATCH",
      params: {
        id: saveTaskId.toString(),
      },
      body: {
        isCompleted: false,
      },
    });

    req.user = { id: user2.id };

    const res = httpMocks.createResponse({
      eventEmitter: EventEmitter,
    });

    await waitForRouteHandlerCompletion(update, req, res);

    expect(res.statusCode).toBe(404);
  });

  // Test 30: Alice cannot delete Bob's task.
  it("30. User2 cannot delete user1's task", async () => {
    const req = httpMocks.createRequest({
      method: "DELETE",
      params: {
        id: saveTaskId.toString(),
      },
    });

    req.user = { id: user2.id };

    const res = httpMocks.createResponse({
      eventEmitter: EventEmitter,
    });

    await waitForRouteHandlerCompletion(deleteTask, req, res);

    expect(res.statusCode).toBe(404);
  });

  // Test 31: Bob can delete his task.
  it("31. User1 can delete the task", async () => {
    const req = httpMocks.createRequest({
      method: "DELETE",
      params: {
        id: saveTaskId.toString(),
      },
    });

    req.user = { id: user1.id };

    const res = httpMocks.createResponse({
      eventEmitter: EventEmitter,
    });

    await waitForRouteHandlerCompletion(deleteTask, req, res);

    expect(res.statusCode).toBe(200);
  });

  // Test 32: Bob no longer has any tasks.
  it("32. Retrieving user1's tasks now returns a 404", async () => {
    const req = httpMocks.createRequest({
      method: "GET",
    });

    req.user = { id: user1.id };

    const res = httpMocks.createResponse({
      eventEmitter: EventEmitter,
    });

    await waitForRouteHandlerCompletion(index, req, res);

    expect(res.statusCode).toBe(404);
  });
});
