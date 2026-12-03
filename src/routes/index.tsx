import { SeoHead } from "../lib/SeoHead";

export default function HomePage() {
  return (
    <>
      <SeoHead title="Home" pathname="/" />
      <h1 class="sr-only">Albatross Society</h1>
    </>
  );
}
