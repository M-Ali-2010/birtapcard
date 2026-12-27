import type { NextConfig } from "next";

/** Наш домен, с www и без. На старом birtapcard.vercel.app всё остаётся как было. */
const OUR_DOMAIN = { type: "host" as const, value: "(?:www\\.)?birtapcard\\.uz" };

/** Каталог услуг: готовые страницы в public/site, их собирает site/build.mjs */
const CATALOGUE = ["uz", "en", "ali", "alim"];

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: "/admin", destination: "/dashboard", permanent: false },
      // Старая презентация открывается по старому адресу, на домене её заменил каталог
      { source: "/info", has: [OUR_DOMAIN], destination: "/", permanent: false },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [{ source: "/", has: [OUR_DOMAIN], destination: "/site/index.html" }],
      afterFiles: [
        ...CATALOGUE.map((page) => ({ source: `/${page}`, destination: `/site/${page}.html` })),
        // Презентация для клиентов лежит в public/info.html,
        // но открывается по короткому адресу /info
        { source: "/info", destination: "/info.html" },
        // Персональное предложение для PDP School
        { source: "/pdp", destination: "/pdp.html" },
        // Макет экрана ссылок под дизайн PDP University — для показа
        { source: "/pdp/university", destination: "/pdp/university.html" },
      ],
      fallback: [],
    };
  },
  async headers() {
    return [
      // В адресе каждого файла есть метка содержимого (?v=…), поэтому браузер может хранить его год
      { source: "/site/a/:file*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      { source: "/site/a/:name.vcf", headers: [{ key: "Content-Type", value: "text/vcard; charset=utf-8" }] },
    ];
  },
};

export default nextConfig;
