import { httpStatus } from "@solidjs/web";
import { SeoHead } from "../lib/SeoHead";

export default function NotFoundPage() {
  httpStatus(404);

  return (
    <>
      <SeoHead title="Page Not Found" noIndex />
      <h1>404</h1>
    </>
  );
}
