import type { NextConfig } from "next";

// GitHub Repository 이름을 변수로 선언한다.
// 실제 저장소 이름과 동일하게 작성해야 한다.
const repoName = "my-portfolio";

const nextConfig: NextConfig = {
  /* config options here */

  // Next.js 프로젝트를 정적 HTML, CSS, JavaScript 파일로 변환한다.
  // GitHub Pages는 별도의 서버 없이 정적 파일을 호스팅하기 때문에 필요하다.
  // 빌드가 완료되면 프로젝트 루트에 out 디렉터리가 생성된다.
  output: "export",
  // URL 마지막에 슬래시(/)를 붙이도록 설정한다.
  // 예: /about → /about/
  // 정적 호스팅 환경에서 디렉터리 기반 경로를 사용하기 좋다.
  trailingSlash: true,

  // GitHub Pages에서 프로젝트를 배포할 경로를 설정한다.
  basePath: process.env.NODE_ENV === "production" ? `/${repoName}` : "",

  images: {
    // Next.js Image 컴포넌트의 서버 이미지 최적화 기능을 비활성화한다.
    //
    // 기본적으로 Next.js는 이미지 최적화를 위해
    // 별도의 서버 기능을 사용할 수 있다.
    //
    // 하지만 GitHub Pages는 Next.js 서버를 실행하지 않고
    // 정적 파일만 호스팅하므로 서버 최적화 기능을 사용할 수 없다.
    //
    // 따라서 원본 이미지를 그대로 제공하도록 설정한다.
    unoptimized: true,
  },

  experimental: {
    agentFeedback: true,
  },
  cacheComponents: false,
  partialPrefetching: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
