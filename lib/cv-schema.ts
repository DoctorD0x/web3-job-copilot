/** JSON schema of the CV fields the AI may write. */
export const cvFieldsSchema = {
  type: "object",
  description: "Only the fields to change. Arrays replace the whole field, so send the complete updated list.",
  properties: {
    name: { type: "string" }, headline: { type: "string" }, location: { type: "string" }, email: { type: "string" },
    summary: { type: "string" }, years: { type: "number" },
    targetRoles: { type: "array", items: { type: "string" } },
    targetRegions: { type: "array", items: { type: "string" } },
    links: { type: "array", items: { type: "object", properties: { label: { type: "string" }, url: { type: "string" } }, required: ["label", "url"] } },
    experience: {
      type: "array",
      items: {
        type: "object",
        properties: {
          company: { type: "string" }, role: { type: "string" }, location: { type: "string" },
          start: { type: "string" }, end: { type: "string" }, summary: { type: "string" },
          bullets: { type: "array", items: { type: "string" } },
        },
        required: ["company", "role", "bullets"],
      },
    },
    projects: { type: "array", items: { type: "object", properties: { name: { type: "string" }, description: { type: "string" }, url: { type: "string" } }, required: ["name"] } },
    skills: { type: "array", items: { type: "string" } },
    languages: { type: "array", items: { type: "string" } },
    education: { type: "array", items: { type: "object", properties: { school: { type: "string" }, degree: { type: "string" }, years: { type: "string" } }, required: ["school"] } },
    awards: { type: "array", items: { type: "string" } },
    proofs: { type: "array", items: { type: "object", properties: { label: { type: "string" }, url: { type: "string" }, metric: { type: "string" } }, required: ["label"] } },
    constraints: { type: "array", items: { type: "string" }, description: "Rules the user sets, e.g. NDAs, things never to mention, preferred name." },
  },
};
