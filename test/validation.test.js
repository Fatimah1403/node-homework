
const { userSchema } = require("../validation/userSchema");
const { taskSchema, patchTaskSchema } = require("../validation/taskSchema");

// ============================================
// USER OBJECT VALIDATION TESTS (1–7)
// ============================================

describe("user object validation tests", () => {
  // Test 1: Reject a trivial password
  it("1. doesn't permit a trivial password", () => {
    // Arrange
    const user = {
      name: "Bob",
      email: "bob@sample.com",
      password: "password",
    };

    // Act
    const { error } = userSchema.validate(user, {
      abortEarly: false,
    });

    // Assert
    expect(
      error?.details.find(
        (detail) => detail.context.key === "password"
      )
    ).toBeDefined();
  });

  // Test 2: Email is required
  it("2. The user schema requires that an email be specified", () => {
    const user = {
      name: "Bob",
      password: "Pa$$word20",
    };

    const { error } = userSchema.validate(user, {
      abortEarly: false,
    });

    expect(
      error?.details.find(
        (detail) => detail.context.key === "email"
      )
    ).toBeDefined();
  });

  // Test 3: Reject an invalid email
  it("3. The user schema does not accept an invalid email", () => {
    const user = {
      name: "Bob",
      email: "invalid-email",
      password: "Pa$$word20",
    };

    const { error } = userSchema.validate(user, {
      abortEarly: false,
    });

    expect(
      error?.details.find(
        (detail) => detail.context.key === "email"
      )
    ).toBeDefined();
  });

  // Test 4: Password is required
  it("4. The user schema requires a password", () => {
    const user = {
      name: "Bob",
      email: "bob@sample.com",
    };

    const { error } = userSchema.validate(user, {
      abortEarly: false,
    });

    expect(
      error?.details.find(
        (detail) => detail.context.key === "password"
      )
    ).toBeDefined();
  });

  // Test 5: Name is required
  it("5. The user schema requires name", () => {
    const user = {
      email: "bob@sample.com",
      password: "Pa$$word20",
    };

    const { error } = userSchema.validate(user, {
      abortEarly: false,
    });

    expect(
      error?.details.find(
        (detail) => detail.context.key === "name"
      )
    ).toBeDefined();
  });

  // Test 6: Validate minimum and maximum name lengths
  it("6. The name must be valid (3 to 30 characters)", () => {
    const invalidNames = ["Bo", "A".repeat(31)];

    const results = invalidNames.map((name) => {
      const user = {
        name,
        email: "bob@sample.com",
        password: "Pa$$word20",
      };

      const { error } = userSchema.validate(user, {
        abortEarly: false,
      });

      return (
        error?.details.some(
          (detail) => detail.context.key === "name"
        ) ?? false
      );
    });

    expect(results).toEqual([true, true]);
  });

  // Test 7: Accept a valid user object
  it("7. If validation is performed on a valid user object, error comes back falsy", () => {
    const user = {
      name: "Bob",
      email: "bob@sample.com",
      password: "Pa$$word20",
    };

    const { error } = userSchema.validate(user);

    expect(error).toBeFalsy();
  });
});

// ============================================
// TASK OBJECT VALIDATION TESTS (8–11)
// ============================================

describe("task object validation tests", () => {
  // Test 8: Title is required
  it("8. The task schema requires a title", () => {
    const task = {
      isCompleted: false,
    };

    const { error } = taskSchema.validate(task, {
      abortEarly: false,
    });

    expect(
      error?.details.find(
        (detail) => detail.context.key === "title"
      )
    ).toBeDefined();
  });

  // Test 9: Reject an invalid completion status
  it("9. If an isCompleted value is specified, it must be valid", () => {
    const task = {
      title: "Learn automated testing",
      isCompleted: "invalid",
    };

    const { error } = taskSchema.validate(task, {
      abortEarly: false,
    });

    expect(
      error?.details.find(
        (detail) => detail.context.key === "isCompleted"
      )
    ).toBeDefined();
  });

  // Test 10: Default completion status is false
  it("10. If isCompleted is not specified, it defaults to false", () => {
    const task = {
      title: "Learn automated testing",
    };

    const { value } = taskSchema.validate(task);

    expect(value.isCompleted).toBe(false);
  });

  // Test 11: Preserve an explicitly supplied true value
  it("11. If isCompleted is true, it remains true after validation", () => {
    const task = {
      title: "Learn automated testing",
      isCompleted: true,
    };

    const { value } = taskSchema.validate(task);

    expect(value.isCompleted).toBe(true);
  });
});

// ============================================
// PATCH TASK VALIDATION TESTS (12–13)
// ============================================

describe("patchTask object validation tests", () => {
  // Test 12: Title is not required for partial updates
  it("12. Test that the title is not required in this case", () => {
    const task = {
      isCompleted: true,
    };

    const { error } = patchTaskSchema.validate(task);

    expect(error).toBeFalsy();
  });

  // Test 13: Omitted completion status remains undefined
  it("13. If no value is provided for isCompleted, it remains undefined", () => {
    const task = {
      title: "Updated task title",
    };

    const { value } = patchTaskSchema.validate(task);

    expect(value.isCompleted).toBeUndefined();
  });
});
