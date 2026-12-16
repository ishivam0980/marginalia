const INTERNAL_FIELDS = new Set(["__v", "importedHash", "sourceKey", "updatedBy"]);

function isPlainObject(val) {
  if (!val || typeof val !== "object") return false;
  const proto = Object.getPrototypeOf(val);
  return proto === Object.prototype || proto === null;
}

function isObjectIdLike(val) {
  return (
    val &&
    typeof val === "object" &&
    typeof val.toHexString === "function" &&
    val._bsontype === "ObjectId"
  );
}

export function serializeValue(val) {
  if (val === null || val === undefined) return val;
  if (val instanceof Date) return val.toISOString();
  if (isObjectIdLike(val)) return val.toHexString();
  if (Array.isArray(val)) return val.map(serializeValue);
  if (typeof val === "object" && (isPlainObject(val) || typeof val.toObject === "function")) {
    const src = typeof val.toObject === "function" ? val.toObject() : val;
    const out = {};
    for (const [k, v] of Object.entries(src)) {
      if (INTERNAL_FIELDS.has(k)) continue;
      if (k === "_id") {
        out.id = serializeValue(v);
        continue;
      }
      out[k] = serializeValue(v);
    }
    return out;
  }
  return val;
}

export function serializeDoc(doc) {
  if (!doc) return null;
  return serializeValue(doc);
}

export function serializeDocs(docs) {
  if (!Array.isArray(docs)) return [];
  return docs.map(serializeValue);
}
