declare module "site:assets" {
  const assets: Record<string, { content: string; type: string; binary: boolean }>;
  export default assets;
}
