import { faker } from "faker";

export const generateTestData = {
  user: () => ({
    email: faker.internet.email(),
    password: "TestPass123!",
    firstName: faker.person.firstName(),
    lastName: faker.person.lastName(),
    displayName: faker.person.fullName(),
  }),

  workspace: () => ({
    name: `Test Workspace ${faker.company.name()}`,
    slug: faker.helpers
      .slugify(`test-ws-${faker.string.alphanumeric(8)}`)
      .toLowerCase(),
    description: faker.company.catchPhrase(),
  }),

  project: () => ({
    name: `Test Project ${faker.commerce.productName()}`,
    identifier: faker.string.alpha({ length: 3, casing: "upper" }),
    description: faker.lorem.paragraph(),
    network: faker.helpers.arrayElement(["0", "1", "2"]), // 0: Secret, 1: Public, 2: Private
    lead: null,
  }),

  issue: () => ({
    name: faker.lorem.sentence(),
    description: faker.lorem.paragraphs(2),
    priority: faker.helpers.arrayElement([
      "urgent",
      "high",
      "medium",
      "low",
      "none",
    ]),
    state: faker.helpers.arrayElement([
      "backlog",
      "unstarted",
      "started",
      "completed",
      "cancelled",
    ]),
    assignees: [],
    labels: [],
    estimate_point: faker.helpers.arrayElement([1, 2, 3, 5, 8]),
    target_date: faker.date.future(),
  }),

  cycle: () => ({
    name: `Sprint ${faker.number.int({ min: 1, max: 100 })}`,
    description: faker.lorem.paragraph(),
    start_date: faker.date.recent(),
    end_date: faker.date.future(),
  }),

  module: () => ({
    name: `Module ${faker.commerce.productAdjective()}`,
    description: faker.lorem.paragraph(),
    lead: null,
    members: [],
    start_date: faker.date.recent(),
    target_date: faker.date.future(),
  }),

  page: () => ({
    name: faker.lorem.words(3),
    description: faker.lorem.sentence(),
    content: faker.lorem.paragraphs(5),
    access: faker.helpers.arrayElement(["0", "1"]), // 0: Private, 1: Public
  }),

  view: () => ({
    name: `View ${faker.word.adjective()}`,
    description: faker.lorem.sentence(),
    filters: {},
    display_filters: {},
  }),

  label: () => ({
    name: faker.word.noun(),
    color: faker.color.rgb({ format: "hex" }),
    description: faker.lorem.sentence(),
  }),

  comment: () => ({
    comment: faker.lorem.paragraph(),
  }),

  attachment: () => ({
    name: faker.system.fileName(),
    size: faker.number.int({ min: 1000, max: 10000000 }),
    type: faker.system.mimeType(),
  }),
};

export const testUsers = {
  admin: {
    email: process.env.TEST_ADMIN_EMAIL || "admin@plane.test",
    password: process.env.TEST_ADMIN_PASSWORD || "AdminPass123!",
  },
  member: {
    email: process.env.TEST_USER_EMAIL || "member@plane.test",
    password: process.env.TEST_USER_PASSWORD || "MemberPass123!",
  },
  viewer: {
    email: "viewer@plane.test",
    password: "ViewerPass123!",
  },
  guest: {
    email: "guest@plane.test",
    password: "GuestPass123!",
  },
};

export const testWorkspaces = {
  default: {
    name: process.env.TEST_WORKSPACE_NAME || "E2E Test Workspace",
    slug: "e2e-test-workspace",
  },
};

export const testProjects = {
  default: {
    name: process.env.TEST_PROJECT_NAME || "E2E Test Project",
    identifier: "E2E",
  },
};
