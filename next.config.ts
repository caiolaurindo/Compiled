import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // As fontes do card são lidas do disco na geração da imagem.
  outputFileTracingIncludes: {
    "/api/card/[user]": ["./node_modules/@fontsource/space-grotesk/files/*.woff", "./node_modules/@fontsource/jetbrains-mono/files/*.woff"],
  },
};

export default nextConfig;
