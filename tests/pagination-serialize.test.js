import { describe, it, expect } from "vitest";
import { parsePagination, buildPaginationMeta } from "../src/server/lib/pagination.js";
import { serializeDoc } from "../src/server/lib/serialize.js";

describe("pagination and serialization", () => {
  it("clamps pagination", () => {
    expect(parsePagination({ page: 0, limit: 500 })).toEqual({ page: 1, limit: 100, skip: 0 });
  });

  it("builds pagination metadata", () => {
    expect(buildPaginationMeta({ page: 2, limit: 20, total: 45 })).toMatchObject({ totalPages: 3, hasNext: true, hasPrev: true });
  });

  it("removes internal fields and ObjectIds", () => {
    const result = serializeDoc({
      _id: { _bsontype: "ObjectId", toHexString: () => "abc123" },
      __v: 4,
      importedHash: "hash",
      sourceKey: "source",
      updatedBy: "admin",
      title: "Guide",
    });
    expect(result).toEqual({ id: "abc123", title: "Guide" });
  });
});
