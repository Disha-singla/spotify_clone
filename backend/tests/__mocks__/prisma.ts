/**
 * Deep auto-mock for the Prisma client.
 *
 * Rather than hand-listing every model/method (and having to update this
 * file every time a controller starts calling a new one), this builds a
 * Proxy that lazily creates a jest.fn() the first time any property is
 * accessed (e.g. prismaMock.user.findUnique, prismaMock.playlist.create).
 * Repeated access returns the same jest.fn() instance so a
 * `.mockResolvedValue` configured in a test sticks across the test body.
 *
 * Usage in a test file (note the ordering — jest.mock must come before any
 * import that transitively pulls in src/config/prisma, since ts-jest does
 * not hoist jest.mock calls the way babel-jest does):
 *
 *   import { prismaMock, resetPrismaMock } from "../__mocks__/prisma";
 *   jest.mock("../../src/config/prisma", () => ({ prisma: prismaMock }));
 *   import request from "supertest";
 *   import { createApp } from "../../src/app";
 *
 *   afterEach(() => resetPrismaMock());
 */

type AnyFn = (...args: unknown[]) => unknown;

// Every jest.fn() created by the proxy below is registered here so
// resetPrismaMock can clear call history / mocked return values without
// needing to walk the (non-enumerable) proxy graph.
const allMockFns: jest.Mock[] = [];

const leafMethods = new Set([
  "findUnique",
  "findUniqueOrThrow",
  "findFirst",
  "findFirstOrThrow",
  "findMany",
  "create",
  "createMany",
  "update",
  "updateMany",
  "upsert",
  "delete",
  "deleteMany",
  "count",
  "aggregate",
  "groupBy",
]);

const topLevelCallables = new Set(["$queryRaw", "$queryRawUnsafe", "$executeRaw", "$executeRawUnsafe", "$connect", "$disconnect"]);

function createDeepMock(): Record<string, unknown> {
  const cache = new Map<string | symbol, unknown>();

  const proxy: Record<string, unknown> = new Proxy(
    {},
    {
      get(_target, prop) {
        if (prop === "then") return undefined; // don't look like a thenable
        if (cache.has(prop)) return cache.get(prop);

        // $transaction supports both $transaction([...promises]) and
        // $transaction(async (tx) => ...) call shapes in real Prisma.
        if (prop === "$transaction") {
          const fn = jest.fn((arg: unknown) => {
            if (Array.isArray(arg)) return Promise.all(arg);
            if (typeof arg === "function") return (arg as AnyFn)(proxy);
            return Promise.resolve(arg);
          });
          allMockFns.push(fn);
          cache.set(prop, fn);
          return fn;
        }

        // $queryRaw/$executeRaw etc. are called as tagged template
        // functions (prisma.$queryRaw`SELECT 1`) — must be callable, and
        // default to resolving rather than returning another proxy.
        if (topLevelCallables.has(prop as string)) {
          const fn = jest.fn().mockResolvedValue(undefined);
          allMockFns.push(fn);
          cache.set(prop, fn);
          return fn;
        }

        let value: unknown;
        if (leafMethods.has(prop as string)) {
          const fn = jest.fn();
          allMockFns.push(fn);
          value = fn;
        } else {
          value = createDeepMock();
        }
        cache.set(prop, value);
        return value;
      },
    }
  );

  return proxy;
}

export const prismaMock = createDeepMock() as unknown as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

/** Clears call history and any mockResolvedValue/mockImplementation set on every mock fn created so far. */
export function resetPrismaMock(): void {
  for (const fn of allMockFns) {
    fn.mockReset();
  }
}
