import type { MetadataRoute } from "next";

/** Reforça o `noindex` do layout: nada aqui deve entrar em índice de busca. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", disallow: "/" },
  };
}
