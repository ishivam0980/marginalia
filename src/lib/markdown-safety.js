import { defaultSchema } from "rehype-sanitize";

export const markdownSanitizeSchema = {
  ...defaultSchema,
  attributes: {
    ...defaultSchema.attributes,
    h2: [...(defaultSchema.attributes?.h2 || []), ["id", /^[-\w]+$/]],
    h3: [...(defaultSchema.attributes?.h3 || []), ["id", /^[-\w]+$/]],
    code: [
      ...(defaultSchema.attributes?.code || []),
      ["className", /^language-[\w-]+$/, "hljs", /^hljs-/],
    ],
    span: [
      ...(defaultSchema.attributes?.span || []),
      ["className", /^hljs-[\w-]+$/],
    ],
    a: [
      ...(defaultSchema.attributes?.a || []),
      ["className", "heading-anchor"],
    ],
  },
};
