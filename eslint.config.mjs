import next from "eslint-config-next/core-web-vitals";
import ts from "eslint-config-next/typescript";

const config = [
  { ignores: [".next/**", "node_modules/**", "next-env.d.ts", "docs/**", "test-results/**", "playwright-report/**"] },
  ...next,
  ...ts,
  // The studio shows short-lived signed URLs from private storage, which next/image cannot optimise.
  { files: ["src/components/studio/**", "src/app/admin/**"], rules: { "@next/next/no-img-element": "off" } },
];

export default config;
